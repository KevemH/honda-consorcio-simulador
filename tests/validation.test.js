import test from "node:test";
import assert from "node:assert/strict";
import {
  slugify,
  normalizeBrazilWhatsapp,
  isValidBrazilWhatsapp,
  isValidPositiveAmount,
  isValidEmail,
  isValidRequestedTerm
} from "../src/lib/validation.js";

test("slugify normaliza acentos, espaços e símbolos", () => {
  assert.equal(slugify("João da Silva / Honda"), "joao-da-silva-honda");
  assert.equal(slugify("  "), "");
});

test("normaliza telefone brasileiro com e sem máscara", () => {
  assert.equal(normalizeBrazilWhatsapp("(82) 99999-9999"), "5582999999999");
  assert.equal(normalizeBrazilWhatsapp("+55 82 99999-9999"), "5582999999999");
  assert.equal(normalizeBrazilWhatsapp("8233334444"), "558233334444");
});

test("rejeita telefone incompleto ou com dígitos excedentes", () => {
  assert.equal(isValidBrazilWhatsapp("9999-9999"), false);
  assert.equal(isValidBrazilWhatsapp("123456789012345"), false);
  assert.equal(normalizeBrazilWhatsapp(""), "");
});

test("aceita somente valores de lance finitos e positivos", () => {
  assert.equal(isValidPositiveAmount("5000"), true);
  assert.equal(isValidPositiveAmount("0"), false);
  assert.equal(isValidPositiveAmount("-1"), false);
  assert.equal(isValidPositiveAmount("1e999"), false);
  assert.equal(isValidPositiveAmount("abc"), false);
});

test("valida e-mail opcional", () => {
  assert.equal(isValidEmail(""), true);
  assert.equal(isValidEmail("cliente@email.com"), true);
  assert.equal(isValidEmail("cliente@"), false);
});

test("limita prazo solicitado a inteiro entre 1 e 120", () => {
  assert.equal(isValidRequestedTerm("80"), true);
  assert.equal(isValidRequestedTerm("12.5"), false);
  assert.equal(isValidRequestedTerm("0"), false);
  assert.equal(isValidRequestedTerm("121"), false);
});
