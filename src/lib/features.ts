// 기능 스위치. 만들어 두었지만 아직 켜지 않은 기능을 한곳에서 관리한다.

/**
 * 인바디 결과지 사진·스크린샷 판독(결과지 촬영 / 스크린샷 선택 버튼).
 * 판독 방식(기기 안 OCR 또는 Claude 비전)을 정할 때까지 꺼 두고, 지금은 직접 입력만 쓴다.
 * 켤 때: 이 값을 true 로 바꾸고, package.json 에 `"predev": "npm run ocr:assets"`, `"prebuild": "npm run ocr:assets"` 를 넣는다
 * (기기 안 OCR 엔진 파일 약 16MB 를 public/ocr 로 복사. 꺼 둔 동안은 앱에 싣지 않는다).
 */
export const PHOTO_IMPORT_ENABLED = false;
