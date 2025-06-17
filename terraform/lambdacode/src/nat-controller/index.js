const AWS = require('aws-sdk');
const ec2 = new AWS.EC2();
const ssm = new AWS.SSM();

const NAT_ENABLED_PARAM = '/terraform/nat-gateway-enabled';

exports.handler = async (event) => {
    console.log('Event:', JSON.stringify(event));
    const body = JSON.parse(event.body || '{}');
    const { action } = body;
    
    try {
        let response;
        
        switch(action) {
            case 'enable':
                response = await enableNATGateway();
                break;
            case 'disable':
                response = await disableNATGateway();
                break;
            case 'status':
                response = await getNATStatus();
                break;
            default:
                throw new Error('Invalid action. Use enable, disable, or status');
        }
        
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(response)
        };
    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ error: error.message })
        };
    }
};

async function enableNATGateway() {
    console.log('Enabling NAT Gateway...');
    
    // Check if NAT already exists
    const existingNat = await checkExistingNAT();
    if (existingNat) {
        console.log('NAT Gateway already exists');
        await updateSSMParameter(true);
        return { 
            message: 'NAT Gateway already exists', 
            natGatewayId: existingNat.NatGatewayId,
            enabled: true,
            state: existingNat.State
        };
    }
    
    // Create EIP
    console.log('Allocating Elastic IP...');
    const eipResult = await ec2.allocateAddress({
        Domain: 'vpc',
        TagSpecifications: [{
            ResourceType: 'elastic-ip',
            Tags: [
                { Key: 'Name', Value: 'nat-eip' },
                { Key: 'ManagedBy', Value: 'nat-controller' }
            ]
        }]
    }).promise();
    console.log('EIP allocated:', eipResult.AllocationId);
    
    // Create NAT Gateway
    console.log('Creating NAT Gateway...');
    const natResult = await ec2.createNatGateway({
        AllocationId: eipResult.AllocationId,
        SubnetId: process.env.PUBLIC_SUBNET_ID,
        TagSpecifications: [{
            ResourceType: 'natgateway',
            Tags: [
                { Key: 'Name', Value: 'custom-nat-gw' },
                { Key: 'ManagedBy', Value: 'nat-controller' }
            ]
        }]
    }).promise();
    console.log('NAT Gateway created:', natResult.NatGateway.NatGatewayId);
    
    // Wait for NAT to be available
    console.log('Waiting for NAT Gateway to be available...');
    await ec2.waitFor('natGatewayAvailable', {
        NatGatewayIds: [natResult.NatGateway.NatGatewayId]
    }).promise();
    
    // Create route
    console.log('Creating route...');
    try {
        await ec2.createRoute({
            RouteTableId: process.env.PRIVATE_ROUTE_TABLE_ID,
            DestinationCidrBlock: '0.0.0.0/0',
            NatGatewayId: natResult.NatGateway.NatGatewayId
        }).promise();
    } catch (err) {
        if (err.code === 'RouteAlreadyExists') {
            console.log('Route already exists, replacing...');
            await ec2.replaceRoute({
                RouteTableId: process.env.PRIVATE_ROUTE_TABLE_ID,
                DestinationCidrBlock: '0.0.0.0/0',
                NatGatewayId: natResult.NatGateway.NatGatewayId
            }).promise();
        } else {
            throw err;
        }
    }
    
    // Update SSM parameter
    await updateSSMParameter(true);
    
    return { 
        message: 'NAT Gateway created successfully', 
        natGatewayId: natResult.NatGateway.NatGatewayId,
        enabled: true,
        state: 'available',
        costInfo: 'Now incurring charges of ~£1.60/day'
    };
}

async function disableNATGateway() {
    console.log('Disabling NAT Gateway...');
    
    const activeNat = await checkExistingNAT();
    if (!activeNat) {
        console.log('No active NAT Gateway found');
        await updateSSMParameter(false);
        return { 
            message: 'No active NAT Gateway found',
            enabled: false,
            state: 'not-found'
        };
    }
    
    // Delete route first
    console.log('Deleting route...');
    try {
        await ec2.deleteRoute({
            RouteTableId: process.env.PRIVATE_ROUTE_TABLE_ID,
            DestinationCidrBlock: '0.0.0.0/0'
        }).promise();
    } catch (err) {
        console.log('Route may already be deleted:', err.message);
    }
    
    // Delete NAT Gateway
    console.log('Deleting NAT Gateway...');
    await ec2.deleteNatGateway({
        NatGatewayId: activeNat.NatGatewayId
    }).promise();
    
    // Wait for deletion
    console.log('Waiting for NAT Gateway deletion...');
    await ec2.waitFor('natGatewayDeleted', {
        NatGatewayIds: [activeNat.NatGatewayId]
    }).promise();
    
    // Release EIP
    if (activeNat.NatGatewayAddresses && activeNat.NatGatewayAddresses[0]) {
        console.log('Releasing Elastic IP...');
        await ec2.releaseAddress({
            AllocationId: activeNat.NatGatewayAddresses[0].AllocationId
        }).promise();
    }
    
    // Update SSM parameter
    await updateSSMParameter(false);
    
    return { 
        message: 'NAT Gateway deleted successfully',
        enabled: false,
        state: 'deleted',
        costInfo: 'No longer incurring NAT Gateway charges'
    };
}

async function getNATStatus() {
    const [actualNat, ssmEnabled] = await Promise.all([
        checkExistingNAT(),
        getSSMParameter()
    ]);
    
    return {
        enabled: !!actualNat,
        desiredEnabled: ssmEnabled,
        state: actualNat ? actualNat.State : 'not-found',
        natGatewayId: actualNat ? actualNat.NatGatewayId : null,
        inSync: !!actualNat === ssmEnabled,
        costInfo: actualNat ? '£1.60/day' : 'No charges'
    };
}

async function checkExistingNAT() {
    const natGateways = await ec2.describeNatGateways({
        Filter: [{
            Name: 'tag:Name',
            Values: ['custom-nat-gw']
        }]
    }).promise();
    
    return natGateways.NatGateways.find(nat => 
        nat.State === 'available' || nat.State === 'pending'
    );
}

async function updateSSMParameter(enabled) {
    await ssm.putParameter({
        Name: NAT_ENABLED_PARAM,
        Value: enabled.toString(),
        Type: 'String',
        Overwrite: true
    }).promise();
}

async function getSSMParameter() {
    try {
        const param = await ssm.getParameter({ Name: NAT_ENABLED_PARAM }).promise();
        return param.Parameter.Value === 'true';
    } catch (err) {
        return false; // Default to false if parameter doesn't exist
    }
}