// entityClass 글자에서 이름을 읽는다.
// 이 명령은 entityClass 를 만드는 쪽의 코드를 쓸 수 없어, class 이름과 관계 대상을 받은 글자에서 읽는다.
//
// 읽는 규칙은 모두 "줄의 맨 앞" 에 묶여 있다. entityClass 는 데코레이터 · 속성 · class 선언을 한 줄에 하나씩 적고,
// 사용자가 적은 글(comment · instruction)은 따옴표 안이나 ' * ' 로 시작하는 JSDoc 줄에만 들어간다.
// 그래서 줄의 맨 앞만 보면 글 안에 든 "@Column(" 같은 글자를 코드로 잘못 읽지 않는다.

// class · 데코레이터 이름에 올 수 있는 글자. class 이름은 <schema>$_$<table> 이라 '$' 가 들어간다.
const IDENTIFIER = String.raw`[\p{ID_Continue}$]+`;

const CLASS_DECLARATION = new RegExp(
  `^export class (${IDENTIFIER}) \\{$`,
  "mu",
);
const RELATION_PROPERTY = new RegExp(
  `^ +${IDENTIFIER}\\?: Relation<(${IDENTIFIER})>;$`,
  "gmu",
);
const DECORATOR = new RegExp(`^ *@(${IDENTIFIER})\\(`, "gmu");

// 소스가 선언하는 class 이름. 선언을 찾지 못하면 undefined 다.
export function readClassName(entityClass: string): string | undefined {
  return CLASS_DECLARATION.exec(entityClass)?.[1];
}

// 관계가 가리키는 class 이름들. 관계 속성은 `rel_<FK 이름>?: Relation<<class>>;` 로 적힌다.
// 자기 테이블을 가리키는 FK 가 있으면 자기 class 이름도 들어 있다.
export function readRelatedClassNames(entityClass: string): string[] {
  return readFirstGroups(entityClass, RELATION_PROPERTY);
}

// 소스가 쓰는 데코레이터 이름들.
export function readDecoratorNames(entityClass: string): string[] {
  return readFirstGroups(entityClass, DECORATOR);
}

// 정규식의 첫 묶음을 겹치지 않게 모아 이름 순으로 돌려준다. 순서를 고정해야 같은 소스에서 항상 같은 파일이 나온다.
function readFirstGroups(source: string, pattern: RegExp): string[] {
  const names = new Set<string>();
  for (const match of source.matchAll(pattern)) {
    names.add(match[1]);
  }
  return [...names].sort();
}
