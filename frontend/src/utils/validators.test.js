import assert from "node:assert/strict";
import test from "node:test";
import { validateAuthForm } from "./validators.js";

const validRegistration = {
  firstName: "Ana",
  lastName: "Ríos",
  email: "ana@example.com",
  password: "secreto"
};

test("registration is rejected when terms have not been accepted", () => {
  const errors = validateAuthForm("register", { ...validRegistration, termsAccepted: false });
  assert.equal(errors.termsAccepted, "Debes aceptar los términos para crear tu cuenta");
});

test("registration passes terms validation after explicit acceptance", () => {
  const errors = validateAuthForm("register", { ...validRegistration, termsAccepted: true });
  assert.equal(errors.termsAccepted, undefined);
});
