import { test } from "node:test";
import assert from "node:assert/strict";
import { LIST_LIMIT, LIST_TITLE_LIMIT, listAddress, listTitle, parseSharedList } from "../apps/web/src/shared-list.js";

const hashOf = (address: string) => address.slice(address.indexOf("#"));

test("a lista vai e volta pelo link na mesma ordem", () => {
  const list = {
    title: "Grafos & árvores; aula 3 #1",
    questions: ["/enade/computacao/2021-bacharelado/q12", "/enade/computacao/2021-bacharelado/q5", "/poscomp/2024/q3", "/enade/computacao/2021-bacharelado/q1"],
  };
  const address = listAddress(list);
  assert.match(address, /^\/lista#t=.+&q=enade\/computacao\/2021-bacharelado:12,5;poscomp\/2024:3;enade\/computacao\/2021-bacharelado:1$/);
  assert.deepEqual(parseSharedList(hashOf(address)), list);
  // Aplicativos de mensagem às vezes codificam o endereço inteiro.
  assert.deepEqual(parseSharedList("#q=poscomp%2F2024%3A3%2C4"), { title: "", questions: ["/poscomp/2024/q3", "/poscomp/2024/q4"] });
});

test("questões repetidas contam uma vez e a lista para no limite do treino", () => {
  assert.deepEqual(parseSharedList("#q=poscomp/2024:3,03,3;poscomp/2024:3")?.questions, ["/poscomp/2024/q3"]);
  const numbers = Array.from({ length: LIST_LIMIT + 5 }, (_, index) => index + 1);
  assert.equal(parseSharedList("#q=poscomp/2024:" + numbers.join(","))?.questions.length, LIST_LIMIT);
  assert.equal(parseSharedList(hashOf(listAddress({ title: "", questions: numbers.map((n) => `/poscomp/2024/q${n}`) })))?.questions.length, LIST_LIMIT);
});

test("o que não é endereço de questão é descartado", () => {
  for (const hash of ["", "#", "#q=", "#t=Só o nome", "#q=//exemplo.com:1", "#q=https://exemplo.com:1", "#q=../admin:1", "#q=poscomp/2024", "#q=poscomp/2024:a", "#q=%E0%A4%A"])
    assert.equal(parseSharedList(hash), null, hash);
  assert.deepEqual(parseSharedList("#q=//exemplo.com:1;poscomp/2024:7")?.questions, ["/poscomp/2024/q7"]);
});

test("o nome da lista é texto curto, sem quebra nem caractere invisível", () => {
  assert.equal(listTitle("  Grafos\n\u202Eaula \u200B 3  "), "Grafos aula 3");
  assert.equal([...listTitle("ã".repeat(200))].length, LIST_TITLE_LIMIT);
});
