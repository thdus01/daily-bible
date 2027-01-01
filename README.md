# 매일 성경읽기

1년 계획표에 따라 성경을 읽고 연구 노트를 적는 앱입니다. React, Vite, Tailwind CSS로 만들었고 휴대폰에 설치할 수 있습니다(PWA).

## 실행

```
npm install
npm run dev
```

http://localhost:5173 에서 열립니다. 배포용 파일은 `npm run build`로 만듭니다.

## 배포

`main` 브랜치에 올리면 Vercel이 자동으로 배포합니다. DB 구조를 바꿨을 때는 `supabase/setup.sql`을 SQL Editor에서 따로 실행해야 합니다.

## 버전

번호는 `package.json`에서 관리하고 설정 화면 아래에 표시됩니다. 새로 올릴 때는 번호를 바꾸고 `CHANGELOG.md`에 바뀐 점을 적은 뒤, 배포를 확인하고 `v1.1.0`처럼 태그를 답니다.

## 기록 저장

- 기기 안 두 곳(localStorage, IndexedDB)에 저장하고, 최근 30일의 사본을 보관합니다.
- Supabase DB와 맞춥니다. 로그인 대신 동기화 키를 씁니다.
- DB를 새로 만들 때는 `supabase/setup.sql`을 SQL Editor에서 실행하고, `src/lib/db-config.js`에 프로젝트 주소와 공개용(Publishable) 키를 넣습니다. `sb_secret_`로 시작하는 키는 넣지 않습니다.

## 폴더

- `src/screens`: 화면
- `src/lib`: 계획표, 저장, 동기화
- `public`: 앱 아이콘, manifest, 오프라인 기능
- `supabase`: DB 설정

성경 본문은 들어 있지 않으며, 읽기 버튼은 jw.org로 연결됩니다.
