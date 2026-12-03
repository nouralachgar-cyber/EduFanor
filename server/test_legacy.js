const mongoose = require("mongoose");
mongoose.connect("mongodb://127.0.0.1:27017/edufanor_test", { useNewUrlParser: true, useUnifiedTopology: true }).then(() => {
  const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    isEmailVerified: { type: Boolean, default: false },
    verificationCode: String,
    verificationCodeExpires: Date,
    verificationAttempts: { type: Number, default: 0 }
  }, { timestamps: true });
  
  const User = mongoose.model("LegacyTest", userSchema);
  
  // Simulate an old user document WITHOUT isEmailVerified field
  const oldUser = new User({ name: "Legacy", email: "legacy@test.com", password: "pass123" });
  oldUser.save().then(() => {
    // Remove isEmailVerified from the DB document to simulate old user
    User.updateOne({ email: "legacy@test.com" }, { $unset: { isEmailVerified: "" } }).then(() => {
      // Load the user with the NEW schema
      User.findOne({ email: "legacy@test.com" }).then(user => {
        console.log("Old user (no isEmailVerified in DB):");
        console.log("  isEmailVerified:", user.isEmailVerified, "type:", typeof user.isEmailVerified);
        console.log("  verificationCode:", user.verificationCode);
        console.log("  status:", user.status);
        console.log("  !isEmailVerified:", !user.isEmailVerified);
        console.log("  Login would be blocked by current check:", !user.isEmailVerified);
        
        // Test the transition: if verificationCode is undefined and status is 'active',
        // the account was likely verified through the old flow
        if (user.verificationCode === undefined && user.status === "active") {
          console.log("\nEvidence of prior verification:");
          console.log("  - status is 'active'");
          console.log("  - verificationCode is undefined");
          console.log("  - This indicates the account was verified through the old flow");
          console.log("  - We should mark isEmailVerified = true and allow login");
        }
        
        mongoose.connection.close();
      }).catch(err => { console.error(err); mongoose.connection.close(); });
    }).catch(err => { console.error(err); mongoose.connection.close(); });
  }).catch(err => { console.error(err); mongoose.connection.close(); });
}).catch(err => { console.error(err); });