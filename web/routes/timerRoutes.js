import express from "express";
import Timer from "../models/Timer.js";
import verifyShop from "../middleware/verifyShop.js";

const adminRouter = express.Router();

adminRouter.get("/", verifyShop, async (req, res) => {
  try {
    const timers = await Timer.find({ shop: req.shopDomain }).sort({
      createdAt: -1,
    });
    res.json(timers);
  } catch (err) {
    console.error("GET /api/timers error:", err);
    res.status(500).json({ error: "Failed to fetch timers." });
  }
});

adminRouter.post("/", verifyShop, async (req, res) => {
  try {
    const {
      title,
      type,
      startDate,
      endDate,
      durationMinutes,
      description,
      targeting,
    } = req.body;

    if (!title || !type) {
      return res.status(400).json({ error: "Title and type are required." });
    }
    if (type === "fixed" && !endDate) {
      return res
        .status(400)
        .json({ error: "endDate is required for fixed timers." });
    }
    if (type === "evergreen" && !durationMinutes) {
      return res
        .status(400)
        .json({ error: "durationMinutes is required for evergreen timers." });
    }

    await Timer.updateMany(
      { shop: req.shopDomain, active: true },
      { active: false }
    );

    const timer = await Timer.create({
      shop: req.shopDomain,
      title: String(title).slice(0, 120),
      type: type || "fixed",
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      durationMinutes:
        type === "evergreen" ? Math.max(1, Number(durationMinutes)) : undefined,
      description: description ? String(description).slice(0, 500) : "",
      targeting: {
        type: targeting?.type || "all",
        ids: Array.isArray(targeting?.ids) ? targeting.ids : [],
      },
      active: true,
    });

    res.status(201).json(timer);
  } catch (err) {
    console.error("POST /api/timers error:", err);
    res.status(500).json({ error: "Failed to create timer." });
  }
});

adminRouter.put("/:id", verifyShop, async (req, res) => {
  try {
    const { title, type, startDate, endDate, durationMinutes, description, targeting } = req.body;
    const timer = await Timer.findOne({
      _id: req.params.id,
      shop: req.shopDomain,
    });
    if (!timer) return res.status(404).json({ error: "Timer not found." });

    if (title !== undefined) timer.title = String(title).slice(0, 120);
    if (type !== undefined) timer.type = type;
    if (startDate !== undefined) timer.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) timer.endDate = endDate ? new Date(endDate) : null;
    if (durationMinutes !== undefined)
      timer.durationMinutes = Math.max(1, Number(durationMinutes));
    if (description !== undefined) timer.description = String(description).slice(0, 500);
    if (targeting !== undefined) {
      timer.targeting = {
        type: targeting?.type || "all",
        ids: Array.isArray(targeting?.ids) ? targeting.ids : [],
      };
    }

    await timer.save();
    res.json(timer);
  } catch (err) {
    console.error("PUT /api/timers/:id error:", err);
    res.status(500).json({ error: "Failed to update timer." });
  }
});

adminRouter.patch("/:id/toggle", verifyShop, async (req, res) => {
  try {
    const timer = await Timer.findOne({
      _id: req.params.id,
      shop: req.shopDomain,
    });
    if (!timer) return res.status(404).json({ error: "Timer not found." });

    if (!timer.active) {
      await Timer.updateMany(
        { shop: req.shopDomain, active: true },
        { active: false }
      );
    }
    timer.active = !timer.active;
    await timer.save();
    res.json(timer);
  } catch (err) {
    console.error("PATCH toggle error:", err);
    res.status(500).json({ error: "Failed to toggle timer." });
  }
});

adminRouter.delete("/:id", verifyShop, async (req, res) => {
  try {
    const result = await Timer.findOneAndDelete({
      _id: req.params.id,
      shop: req.shopDomain,
    });
    if (!result) return res.status(404).json({ error: "Timer not found." });
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/timers error:", err);
    res.status(500).json({ error: "Failed to delete timer." });
  }
});

const storefrontRouter = express.Router();

storefrontRouter.get("/active", async (req, res) => {
  try {
    const shop = req.query.shop;
    if (!shop || !/^[a-zA-Z0-9-]+\.myshopify\.com$/.test(shop)) {
      return res.status(400).json({ error: "Invalid shop parameter." });
    }

    const timer = await Timer.findOne({ shop, active: true }).select(
      "title type startDate endDate durationMinutes description targeting"
    );

    if (!timer) {
      return res.json({ timer: null });
    }

    if (timer.type === "fixed" && new Date(timer.endDate) < new Date()) {
      return res.json({ timer: null });
    }

    res.json({ timer });
  } catch (err) {
    console.error("GET storefront/active error:", err);
    res.status(500).json({ error: "Failed to fetch timer." });
  }
});

storefrontRouter.post("/track", async (req, res) => {
  try {
    const { shop, timerId, event } = req.body;
    if (!shop || !timerId || !['impression', 'addToCartClick'].includes(event)) {
      return res.status(400).json({ error: "Invalid tracking payload." });
    }
    if (!/^[a-zA-Z0-9-]+\.myshopify\.com$/.test(shop)) {
      return res.status(400).json({ error: "Invalid shop parameter." });
    }

    const field = event === "impression" ? "impressions" : "addToCartClicks";
    await Timer.updateOne(
      { _id: timerId, shop },
      { $inc: { [field]: 1 } }
    );

    res.json({ success: true });
  } catch (err) {
    console.error("POST storefront/track error:", err);
    res.status(500).json({ error: "Failed to track event." });
  }
});

export { adminRouter, storefrontRouter };
