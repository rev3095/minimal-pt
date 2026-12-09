// 파일 내보내기. 웹은 브라우저 다운로드, 앱은 웹뷰가 다운로드를 못 하므로
// 기기 임시 폴더에 쓴 뒤 공유 시트(드라이브·메일·파일 앱 등)로 넘긴다.
import { isNativeApp } from './platform';

export async function saveTextFile(name: string, text: string, mime = 'application/json', dialogTitle = '백업 파일 저장'): Promise<void> {
  if (isNativeApp) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const res = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, url: res.uri, dialogTitle });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
