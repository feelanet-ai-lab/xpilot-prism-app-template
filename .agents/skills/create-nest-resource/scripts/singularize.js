#!/usr/bin/env node
"use strict";

// 영어 복수형 → 단수형. 리소스 이름(orders)에서 DTO · class 의 단수 이름(order)을 만든다.
// "es" 를 붙여 복수가 되는 어미 가운데 -sses · -xes · -ches · -shes 는 "es" 를 뗀다(classes → class, boxes → box).
// 그 밖의 -s 는 "s" 만 뗀다(orders → order, cases → case).
// ponytail: bus · status 처럼 s 하나로 끝나는 단어는 buses → buse 로 잘못 나온다(case → cases 와 글자로 구분할 수 없다).
//   리소스 이름에는 드물다. 그런 이름이면 만든 뒤 단수 이름만 고친다.
function singularize(str) {
  if (str.endsWith("ies")) return str.slice(0, -3) + "y"; // categories → category
  if (str.endsWith("ss")) return str; // 이미 단수(class, address 등)
  // -sses/-xes/-ches/-shes 는 "es" 추가형 → "es" 제거: classes→class, boxes→box, watches→watch
  if (/(?:ss|x|ch|sh)es$/.test(str)) return str.slice(0, -2);
  // 그 외 -s (단일 -ses 포함)는 "s" 만 제거: orders→order, cases→case, licenses→license
  if (str.endsWith("s")) return str.slice(0, -1);
  return str;
}

module.exports = { singularize };

// 직접 실행하면 스스로 검사한다(node singularize.js). require 로 불러 쓸 때는 돌지 않는다.
if (require.main === module) {
  const assert = require("assert");
  const expected = {
    "support-cases": "support-case",
    licenses: "license",
    phases: "phase",
    purchases: "purchase",
    releases: "release",
    databases: "database",
    orders: "order",
    users: "user",
    categories: "category",
    entries: "entry",
    classes: "class",
    addresses: "address",
    boxes: "box",
    watches: "watch",
    dishes: "dish",
  };
  for (const [plural, singular] of Object.entries(expected)) {
    const actual = singularize(plural);
    assert.strictEqual(
      actual,
      singular,
      `${plural} → ${actual} (기대: ${singular})`,
    );
  }
  console.log(
    `singularize self-check passed (${Object.keys(expected).length} cases)`,
  );
}
