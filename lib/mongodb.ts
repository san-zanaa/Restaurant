import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URL || "mongodb://localhost:27017";

declare global {
  var _mongoClient: MongoClient | undefined;
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClient) {
    global._mongoClient = new MongoClient(uri);
    global._mongoClientPromise = global._mongoClient.connect();
  }
  client = global._mongoClient;
  clientPromise = global._mongoClientPromise!;
} else {
  client = new MongoClient(uri);
  clientPromise = client.connect();
}

export { client as mongoClient, clientPromise };

export async function getDb(): Promise<Db> {
  const connected = await clientPromise;
  return connected.db("restaurant");
}