import test from "node:test";
import assert from "node:assert/strict";
import {
  getDepartmentForCategory,
  validateCategory,
  validateLocation,
  validateStringLength,
} from "../src/lib/server/validation";

test("category-to-department mapping routes all four fixed categories", () => {
  assert.equal(getDepartmentForCategory(validateCategory("GARBAGE")), "SANITATION");
  assert.equal(getDepartmentForCategory(validateCategory("ROAD_DAMAGE")), "ROAD_INFRASTRUCTURE");
  assert.equal(getDepartmentForCategory(validateCategory("DRAINAGE")), "DRAINAGE");
  assert.equal(getDepartmentForCategory(validateCategory("WATER_LEAKAGE")), "WATER_MANAGEMENT");
});

test("validateCategory rejects unsupported categories", () => {
  assert.throws(() => validateCategory("STREETLIGHT"), { message: /Invalid complaint category/ });
  assert.throws(() => validateCategory(123), { message: /Invalid complaint category/ });
});

test("validateStringLength enforces min and max bounds after trimming", () => {
  assert.equal(validateStringLength("  Pothole  ", "Title", 5, 100), "Pothole");
  assert.throws(() => validateStringLength("  abc  ", "Title", 5, 100), { message: /between 5 and 100/ });
  assert.throws(() => validateStringLength("x".repeat(101), "Title", 5, 100), {
    message: /between 5 and 100/,
  });
});

test("validateLocation accepts valid coordinates and rejects out-of-range values", () => {
  const base = { latitude: 11.0168, longitude: 76.9558, addressDescription: "Near main bus stop" };
  const valid = validateLocation(base);
  assert.equal(valid.latitude, 11.0168);
  assert.throws(() => validateLocation({ ...base, latitude: 95 }), { message: /Latitude/ });
  assert.throws(() => validateLocation({ ...base, longitude: -190 }), { message: /Longitude/ });
  assert.throws(() => validateLocation({ ...base, addressDescription: "ab" }), {
    message: /between 3 and 150/,
  });
});
