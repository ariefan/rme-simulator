import "./load-env";
import { hashPassword } from "better-auth/crypto";
import { db } from "../index";
import * as schema from "../schema";

type UserRole = typeof schema.user.$inferInsert["role"];

type UserSeed = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
};

const defaultUsers: UserSeed[] = [
  {
    id: "user-admin",
    name: "Admin User",
    email: "admin@example.com",
    password: "Password123!",
    role: "admin",
  },
  {
    id: "user-student",
    name: "Student User",
    email: "student@example.com",
    password: "Password123!",
    role: "student",
  },
  {
    id: "user-lecturer",
    name: "Lecturer User",
    email: "lecturer@example.com",
    password: "Password123!",
    role: "lecturer",
  },
];

export async function seedDefaultUsers() {
  console.log("👥 Seeding default users...");

  for (const userSeed of defaultUsers) {
    const email = userSeed.email.toLowerCase();
    const hashedPassword = await hashPassword(userSeed.password);

    const [userRecord] = await db
      .insert(schema.user)
      .values({
        id: userSeed.id,
        name: userSeed.name,
        email,
        emailVerified: true,
        role: userSeed.role,
      })
      .onConflictDoUpdate({
        target: schema.user.email,
        set: {
          name: userSeed.name,
          role: userSeed.role,
          emailVerified: true,
          updatedAt: new Date(),
        },
      })
      .returning();

    if (!userRecord) {
      throw new Error("Failed to insert or update user seed");
    }

    const accountPrimaryId = `account-${userRecord.id}`;

    await db
      .insert(schema.account)
      .values({
        id: accountPrimaryId,
        accountId: userRecord.id,
        providerId: "credential",
        userId: userRecord.id,
        password: hashedPassword,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.account.id,
        set: {
          password: hashedPassword,
          updatedAt: new Date(),
        },
      });

    console.log(`   • ${userSeed.role} -> ${email}`);
  }
}

if (require.main === module) {
  seedDefaultUsers()
    .then(() => {
      console.log("✅ User seeding complete");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ User seeding failed:", error);
      process.exit(1);
    });
}
