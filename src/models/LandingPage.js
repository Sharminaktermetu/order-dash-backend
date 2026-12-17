import mongoose from "mongoose";

const landingPageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    short: { type: String, required: true, trim: true },
    prefix: { type: String, required: true, trim: true, uppercase: true },
    url: { type: String, default: "", trim: true },
    icon: { type: String, default: "droplet", trim: true },
    color: { type: String, default: "#0284c7", trim: true },
    tint: { type: String, default: "#e0f2fe", trim: true },
  },
  { timestamps: true }
);

export default mongoose.model("LandingPage", landingPageSchema);
