import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import cors from "cors";
import "dotenv/config";
import { createRemoteJWKSet, jwtVerify } from "jose";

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
const bookingsCollection = database.collection("bookings");

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).send({
      msg: "Unauthorized",
    });
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).send({
      msg: "Unauthorized",
    });
  }

  const JWKS = createRemoteJWKSet(
    new URL(`${process.env.CLIENT_URL}/api/auth/jwks`),
  );

  try {
    const { payload } = await jwtVerify(token, JWKS);

    // Verified user information
    req.user = payload;

    console.log("Verified Payload:", payload);

    return next();
  } catch (error) {
    console.error("Token verification failed:", error);

    return res.status(401).send({
      msg: "Invalid or expired token",
    });
  }
};

app.get("/", (req, res) => {
  res.send({ message: `Server is Running On PORT ${PORT}` });
});

app.get("/destinations", verifyToken, async (req, res) => {
  const cursor = destinationsCollection.find({});
  const destinations = await cursor.toArray();
  res.send(destinations);
});

app.get("/destinations/:id", verifyToken, async (req, res) => {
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

app.delete("/destinations/:id", async (req, res) => {
  const id = req.params.id;
  const result = await destinationsCollection.deleteOne({
    _id: new ObjectId(id),
  });
  res.json(result);
});

app.post("/destinations", verifyToken, async (req, res) => {
  try {
    const newDestination = req.body;

    const result = await destinationsCollection.insertOne(newDestination);

    res.status(201).send({
      acknowledged: result.acknowledged,
      insertedId: result.insertedId,
      message: "Destination added successfully!",
    });
  } catch (error) {
    console.error("Error adding destination:", error);

    res.status(500).send({
      success: false,
      message: "Failed to add destination.",
    });
  }
});

app.post("/booking", async (req, res) => {
  try {
    const newBooking = req.body;
    const result = await bookingsCollection.insertOne(newBooking);
    res.status(201).send({
      acknowledged: result.acknowledged,
      insertedId: result.insertedId,
      message: "Booking added successfully!",
    });
  } catch (error) {
    console.error("Error adding booking:", error);
    res.status(500).send({
      success: false,
      message: "Failed to add booking.",
    });
  }
});

app.get("/bookings/:userId", async (req, res) => {
  const userId = req.params.userId;
  const cursor = bookingsCollection.find({ userId: userId });
  const bookingData = await cursor.toArray();
  res.send(bookingData);
});

app.delete("/my-booking/:id", async (req, res) => {
  const id = req.params.id;
  const result = await bookingsCollection.deleteOne({ "destination._id": id });
  res.send(result);
  console.log(id);
});

app.listen(PORT, () => {
  console.log(`Server is Running on PORT ${PORT}`);
});

export default app;
