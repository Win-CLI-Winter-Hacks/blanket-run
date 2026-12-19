const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand, ScanCommand, PutCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');

const endpoint = process.env.DYNAMODB_ENDPOINT;
const db = DynamoDBDocumentClient.from(new DynamoDBClient(endpoint ? { endpoint } : {}));
const tables = {
  donations: process.env.DONATIONS_TABLE,
  shelters: process.env.SHELTERS_TABLE,
  deliveries: process.env.DELIVERIES_TABLE,
  volunteers: process.env.VOLUNTEERS_TABLE,
};

async function get(table, key) {
  const result = await db.send(new GetCommand({
    TableName: table, Key: key, ConsistentRead: true,
  }));
  return result.Item;
}

async function list(table) {
  const items = [];
  let nextKey;
  do {
    const page = await db.send(new ScanCommand({
      TableName: table, ExclusiveStartKey: nextKey, ConsistentRead: true,
    }));
    items.push(...page.Items);
    nextKey = page.LastEvaluatedKey;
  } while (nextKey);
  return items;
}

function put(table, keyName, item) {
  return db.send(new PutCommand({
    TableName: table,
    Item: item,
    ConditionExpression: 'attribute_not_exists(#id)',
    ExpressionAttributeNames: { '#id': keyName },
  }));
}

async function update(params) {
  try {
    const result = await db.send(new UpdateCommand({ ...params, ReturnValues: 'ALL_NEW' }));
    return result.Attributes;
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') return null;
    throw err;
  }
}

module.exports = { db, tables, get, list, put, update };
