import { adminAuth } from "../lib/firebase-admin";
import { prisma } from "../lib/prisma";

const EMAIL = "janithmg@gmail.com";   // Firebase eke thiyena admin email eka
const NAME = "Admin";

async function createAdmin() {
  // 1. Firebase user eka thiyenawanam reuse, nathnam hadanna
  let fbUser;
  try {
    fbUser = await adminAuth.getUserByEmail(EMAIL);
    console.log("Firebase user found:", fbUser.uid);
  } catch (e: any) {
    if (e.code !== "auth/user-not-found") throw e;
    fbUser = await adminAuth.createUser({
      email: EMAIL,
      password: "ChangeMe123!",
      emailVerified: true,
    });
    console.log("Firebase user created:", fbUser.uid);
  }

  // 2. DB row eka upsert (reset karapu DB ekata aluthen hadenawa)
  const user = await prisma.user.upsert({
    where: { firebaseUid: fbUser.uid },
    update: { role: "ADMIN" },
    create: {
      firebaseUid: fbUser.uid,
      email: EMAIL,
      name: NAME,
      role: "ADMIN",
    },
  });

  console.log("Admin ready:", user.id, user.email);
}

createAdmin()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => process.exit(0));