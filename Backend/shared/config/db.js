import mongoose from "mongoose";

const connectDB = async () => {
  try {
    // Prefer environment variable, fall back to local DB
    const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/workflow-pro";

    if (!uri) {
      throw new Error("MongoDB connection URI is missing.");
    }

    await mongoose.connect(uri);

    console.log("✅ MongoDB Connected Successfully");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);
    process.exit(1); // Stop server if DB fails
  }
};

export default connectDB;