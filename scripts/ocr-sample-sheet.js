// 개발용: 인바디 결과지와 비슷한 배치의 이미지를 캔버스로 그린다(브라우저 콘솔에서 실행).
// 실제 결과지 사진 없이 글자 인식(OCR) 경로를 끝까지 시험할 때 쓴다. 앱 번들에는 들어가지 않는다.
// window.makeInBodySample({ photo: true }) → Promise<File>
window.makeInBodySample = async function makeInBodySample({ photo = false } = {}) {
  const W = 1240;
  const H = 1754;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#111';
  const font = (px, bold = false) => (g.font = `${bold ? '700' : '400'} ${px}px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`);
  const text = (s, x, y, px = 26, bold = false) => {
    font(px, bold);
    g.fillText(s, x, y);
  };

  text('InBody 270', 60, 80, 44, true);
  text('신장 175cm   연령 33   성별 남성   검사일시 2026.11.10 09:12', 60, 140, 26);

  text('체성분분석', 60, 220, 30, true);
  const comp = [
    ['체수분', '(L)', '44.9', '(39.8~48.6)'],
    ['단백질', '(kg)', '12.2', '(10.6~13.0)'],
    ['무기질', '(kg)', '4.30', '(3.68~4.50)'],
    ['체지방량', '(kg)', '14.6', '(9.1~14.5)'],
  ];
  comp.forEach(([a, u, v, r], i) => {
    const y = 280 + i * 52;
    text(a, 80, y);
    text(u, 260, y, 22);
    text(v, 420, y, 28, true);
    text(r, 560, y, 22);
  });

  text('골격근·지방분석', 60, 540, 30, true);
  const bars = [
    ['체중', '(kg)', ['55', '70', '85', '100', '115', '130', '145'], '76.0', 0.42],
    ['골격근량', '(kg)', ['70', '80', '90', '100', '110', '120', '130'], '33.0', 0.48],
    ['체지방량', '(kg)', ['40', '60', '80', '100', '160', '220', '280'], '14.6', 0.55],
  ];
  bars.forEach(([a, u, ticks, v, len], i) => {
    const y = 620 + i * 90;
    text(a, 80, y);
    text(u, 230, y, 22);
    ticks.forEach((t, j) => text(t, 360 + j * 95, y - 30, 18));
    g.fillRect(360, y - 18, 620 * len, 20);
    text(v, 370 + 620 * len, y, 26, true);
  });

  text('비만분석', 60, 930, 30, true);
  text('체지방률', 80, 1000);
  text('(%)', 230, 1000, 22);
  ['0.0', '10.0', '20.0', '30.0', '40.0'].forEach((t, j) => text(t, 360 + j * 130, 970, 18));
  g.fillRect(360, 982, 250, 20);
  text('19.2', 620, 1000, 26, true);

  text('연구항목', 60, 1100, 30, true);
  const research = [
    ['제지방량', '61.4 kg', '(55.6~68.0)'],
    ['기초대사량', '1696 kcal', '(1782~2084)'],
    ['복부지방률', '0.87', '(0.80~0.90)'],
    ['내장지방레벨', '6', '(1~9)'],
  ];
  research.forEach(([a, v, r], i) => {
    const y = 1160 + i * 52;
    text(a, 80, y);
    text(v, 360, y, 26, true);
    text(r, 560, y, 22);
  });
  text('인바디점수', 80, 1420, 28, true);
  text('80 /100점', 360, 1420, 34, true);
  text('적정체중 72.3 kg    체중조절 -3.7 kg', 80, 1520, 24);

  let out = c;
  if (photo) {
    // 휴대폰으로 찍은 것처럼: 살짝 기울이고, 누런 종이·그림자·흐림·잡티
    const p = document.createElement('canvas');
    p.width = W;
    p.height = H;
    const q = p.getContext('2d');
    q.fillStyle = '#d9d2c3';
    q.fillRect(0, 0, W, H);
    q.translate(W / 2, H / 2);
    q.rotate((1.5 * Math.PI) / 180);
    q.filter = 'blur(1.2px) sepia(0.35)';
    q.drawImage(c, -W / 2 + 10, -H / 2 + 10, W - 20, H - 20);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.filter = 'none';
    const grad = q.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.28)');
    q.fillStyle = grad;
    q.fillRect(0, 0, W, H);
    const img = q.getImageData(0, 0, W, H);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 36;
    for (let i = 0; i < img.data.length; i += 4) {
      const n = rnd();
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n;
    }
    q.putImageData(img, 0, 0);
    out = p;
  }
  const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.85));
  return new File([blob], photo ? 'inbody-photo.jpg' : 'inbody-scan.jpg', { type: 'image/jpeg' });
};
