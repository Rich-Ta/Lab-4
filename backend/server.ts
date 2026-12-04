//Imports

import express, { type Express } from "express";
import mongoose from "mongoose";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import "dotenv/config";
import User from "./models/user";

//Main variables

const server: Express = express();
const port: number = 3000;
const { MONGO_URI, JWT_SECRET } = process.env;

//Middleware
server.use(express.urlencoded({ extended: true }));
server.use(express.json());
server.use(cors());

//If either strings are not found in .env, then throw this error.

if (!MONGO_URI || !JWT_SECRET) {
  throw new Error("Mongo URI or JWT secret is not found in .env");
}

//Connecting to DB and starting server
mongoose
  .connect(MONGO_URI)
  .then(() =>
    server.listen(port, () =>
      console.log(`Connect to DB \nServer is listening on port ${port}`),
    ),
  )
  .catch((error) => console.log(error));

//Routes
//Root route will redirect to /users

server.get("/", (request, response) => {
  response.redirect("/users");
});

//GET users route
server.get("/users", async (request, response) => {
  try {
    const users = await User.find();
    response.status(200).send(users);
  } catch (error) {
    console.log(error);
    response.status(500).send(error);
  }
});

//POST registry route to create new users

server.post("/register", async (request, response) => {
  const { username, password } = request.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();
    response
      .status(200)
      .send({ message: `User ${username} has been created!` });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      return response.status(409).send({ message: "Username already exists" });
    }
  }
});

//POST login route to authenticate users by finding username
// comparing their hashed password with the password they entered
server.post("/login", async (request, response) => {
  const { username, password } = request.body;
  try {
    //Checking if username exists on DB
    const loginUser = await User.findOne({ username });
    if (!loginUser) {
      return response
        .status(400)
        .send({ message: "Incorrect username or password" });
    }
    //IF user exists, check if password on DB matches with user inputted password
    const matchPassword = await bcrypt.compare(password, loginUser.password);
    if (!matchPassword) {
      return response
        .status(400)
        .send({ message: "Incorrect username or password" });
    }
    //User is authenticated, creating new JWT token to confirm the authenticity of user
    const jwtToken = jwt.sign({ id: loginUser._id, username }, JWT_SECRET, {
      expiresIn: "1h",
    });
    return response
      .status(200)
      .send({ message: "User is authenticated", token: jwtToken });
  } catch (error) {
    console.log(error);
    response.status(500).send(error);
  }
});
