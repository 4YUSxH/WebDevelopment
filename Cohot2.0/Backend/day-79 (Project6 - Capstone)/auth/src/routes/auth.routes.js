import { Router } from "express";
import userModel from "../models/user.model.js";
import passport from "passport";
import jwt from "jsonwebtoken";

const authRouter = Router();

authRouter.get(
  "/google",
  passport.authenticate("google", {
    session: false,
    scope: ["profile", "email"],
  }),
);

authRouter.get(
  "/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/" }),
  async (req, res) => {
    try {
      const { id, displayName, email, photos } = req.user;

      let user = await userModel.findOne({ googleId: id });

      if (!user) {
        user = new userModel({
          googleId: id,
          name: displayName,
          email: email,
          avatar: photos[0].value,
        });
        await user.save();
      }

      //   Generate a JWT token for the user
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
        expiresIn: "1d",
      });

      //   Set the token in a cookie
      res.cookie("token", token, { httpOnly: true });

      //   Redirect the user to a welcome page or dashboard
      res.redirect(`/`);
    } catch (err) {
      console.error("Error during Google authentication callback:", err);
      res.redirect("/");
    }
  },
);

export default authRouter;
