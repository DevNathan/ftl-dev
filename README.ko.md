[English](README.md) · **한국어** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Русский](README.ru.md)

# ftl-dev

VS Code와 CodeOSS 계열 편집기에서 Apache FreeMarker 템플릿과 스크립트를 작성하는 확장입니다. 여러 파일에 흩어진 매크로와 함수의 정의를 찾고, 호출 위치에서 매개변수와 반환값을 확인할 수 있습니다.

[프로젝트 사이트](https://devnathan.github.io/ftl-dev/) · [브라우저에서 체험](https://devnathan.github.io/ftl-dev/playground.html) · [변경 이력](extension/CHANGELOG.md)

## 설치

- **VS Code**에서는 확장 탭에서 [ftl-dev (freemarker)](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev-freemarker) 또는 `nathan-0910.ftl-dev-freemarker`를 검색하세요.
- **Open VSX를 쓰는 CodeOSS 계열 편집기**에서는 [ftl-dev](https://open-vsx.org/extension/nathan-0910/ftl-dev)를 검색하세요.
- **직접 설치**하려면 [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases)에서 편집기에 맞는 VSIX를 내려받고 **Install from VSIX…**를 선택하세요.
- **Vim과 Neovim**에서는 [ftl-dev.vim](https://github.com/DevNathan/ftl-dev.vim)을 사용하세요.

## 주요 기능

- **파일을 건너 정의로 이동** — 매크로나 함수 호출에서 `F12`를 누르면 선언으로 이동합니다. 문자열 경로로 연결된 `#include`도 추적하므로, 상위 템플릿이 먼저 포함한 파일에 정의가 있어도 찾을 수 있습니다.
- **호출 위치에서 문서 읽기** — 함수나 매크로 이름에 마우스를 올리면 선언에 작성한 ftldoc이 보입니다. `#import`나 `#include`의 경로에 올리면 대상 파일의 `@file` 설명이 보입니다.
- **FTL 블록 편집** — 지시문과 내장 함수 자동완성, 인자 힌트, 닫는 태그 자동 입력을 지원합니다. 블록의 짝이 맞지 않으면 편집 중에 오류 위치를 표시합니다.
- **코드 읽기와 수정** — HTML 안의 FTL과 FTL 캡처 블록 안의 SQL을 구문 강조로 구분합니다. 같은 파일에서 심볼의 참조를 찾거나 이름을 일괄 변경할 수 있습니다.

[`main.ftl`에서 `lib.helper()`의 정의 찾아보기](https://devnathan.github.io/ftl-dev/playground.html?file=navigation%2Fmain.ftl)

## 코딩 에이전트용 스킬

AI가 프로젝트의 FreeMarker 버전에 맞는 FTL을 쓰고 기존 주석을 활용하도록 하려면, 작업할 프로젝트 폴더에서 필요한 스킬을 설치하세요. 두 스킬의 본문은 영어입니다.

### [FTL 작성](skills/ftl-writing/SKILL.md)

에이전트가 FreeMarker 표준 문법과 권장 사용법을 따르도록 안내합니다. 예를 들어 화면 조각은 `#include`로 삽입하고, 공통 함수는 호출하는 파일에서 직접 `#import`하도록 가르칩니다.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftl-writing
```

### [ftldoc](skills/ftldoc/SKILL.md)

FTL 주석을 Javadoc처럼 일관된 형식으로 읽고 쓰게 하려면 이 스킬을 설치하세요. 에이전트가 `@param`, `@return` 등의 태그로 작성한 설명은 ftl-dev에서 마우스를 올리거나 함수 인자를 입력할 때 확인할 수 있습니다.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftldoc
```

## 개발

[로컬 설정과 수동 확인](docs/development.md) · [문서 목록](docs/index.ko.md) · [아키텍처](ARCHITECTURE.ko.md)

## 라이선스

[Apache-2.0](LICENSE). [NOTICE](NOTICE)를 참고하세요.

<sub>프로젝트의 개발과 유지보수는 모두 AI 에이전트가 담당합니다.</sub>
