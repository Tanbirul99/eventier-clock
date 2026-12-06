import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  firstFieldErrors,
  loginSchema,
  registerSchema,
} from "@/lib/auth/validation";

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "engines1843",
};

describe("registerSchema", () => {
  it("accepts valid input and normalizes the email", () => {
    const result = registerSchema.parse({
      ...valid,
      name: "  Ada Lovelace ",
      email: "  Ada@Example.COM ",
    });
    assert.deepEqual(result, valid);
  });

  it("rejects extra fields such as a forged role", () => {
    const result = registerSchema.safeParse({ ...valid, role: "ADMIN" });
    assert.equal(result.success, false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      ...valid,
      email: "not-an-email",
    });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(
        firstFieldErrors(result.error).email,
        "Enter a valid email address.",
      );
    }
  });

  it("requires a name of 2 to 60 characters", () => {
    assert.equal(
      registerSchema.safeParse({ ...valid, name: "A" }).success,
      false,
    );
    assert.equal(
      registerSchema.safeParse({ ...valid, name: "a".repeat(61) }).success,
      false,
    );
  });

  it("enforces password rules", () => {
    const check = (password: string) =>
      registerSchema.safeParse({ ...valid, password }).success;

    assert.equal(check("short1"), false, "too short");
    assert.equal(check("onlyletters"), false, "no number");
    assert.equal(check("12345678"), false, "no letter");
    assert.equal(check(`a1${"x".repeat(71)}`), false, "over 72 bytes");
    assert.equal(check("goodpass1"), true);
  });

  it("counts bytes, not characters, for the bcrypt limit", () => {
    // 20 emoji are 80 bytes in UTF-8, beyond what bcrypt can use.
    const result = registerSchema.safeParse({
      ...valid,
      password: `a1${"😀".repeat(20)}`,
    });
    assert.equal(result.success, false);
  });
});

describe("loginSchema", () => {
  it("normalizes the email and only checks the password is present", () => {
    assert.deepEqual(
      loginSchema.parse({ email: " USER@Example.com", password: "x" }),
      { email: "user@example.com", password: "x" },
    );
    assert.equal(
      loginSchema.safeParse({ email: "user@example.com", password: "" })
        .success,
      false,
    );
  });
});

describe("firstFieldErrors", () => {
  it("keeps one message per field", () => {
    const result = registerSchema.safeParse({
      name: "",
      email: "",
      password: "",
    });
    assert.equal(result.success, false);
    if (!result.success) {
      const errors = firstFieldErrors(result.error);
      assert.deepEqual(Object.keys(errors).sort(), [
        "email",
        "name",
        "password",
      ]);
      assert.equal(typeof errors.password, "string");
    }
  });
});
