import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import cors from "cors";
import "dotenv/config";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const client = new MongoClient(process.env.MONGO_DB_URI);
export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

const connectedClient = await connectToMongoDB();
const database = connectedClient.db("wander_lust_04");
const destinationsCollection = database.collection("destinations");

app.get("/", (req, res) => {
  res.send({ massage: `Server is Running On PORT ${PORT}` });
});

app.get("/destinations", async (req, res) => {
  const cursor = destinationsCollection.find({});
  const destinations = await cursor.toArray();
  res.send(destinations);
});

app.get("/destinations/:id", async (req, res) => {
  const id = req.params.id;
  const result = await destinationsCollection.findOne({
    _id: new ObjectId(id),
  });

  res.send(result);
});

app.patch("/destinations/:id", async (req, res) => {
  const id = req.params.id;
  const updatedData = req.body;
  const result = await destinationsCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updatedData },
  );
  res.status(200).json(result);
});

app.listen(PORT, () => {
  console.log(`Server is Running on PORT ${PORT}`);
});
