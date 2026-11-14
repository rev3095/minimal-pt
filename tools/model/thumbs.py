# 운동 백과 목록용 3D 썸네일을 만든다: public/thumbs/<종목 id>.webp, public/thumbs/m-<근육>.webp
# 개발 서버(npx vite --port 5199 --strictPort)가 떠 있어야 한다. 실행: python tools/model/thumbs.py [id ...]
import base64, io, json, os, re, subprocess, sys, tempfile
from PIL import Image

CHROME = os.environ.get('CHROME', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
PORT = os.environ.get('PORT', '5199')
OUT = 'public/thumbs'
MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core']


def exercise_ids():
    src = open('src/lib/exercises.ts', encoding='utf-8').read()
    return re.findall(r"^  e\('([a-z_]+)'", src, re.M)


def render(ids, worker=0):
    url = f'http://localhost:{PORT}/dev3d.html?thumbs=1&w=360&h=360&ids=' + ','.join(ids)
    prof = os.path.join(tempfile.gettempdir(), f'b3d-chrome-thumbs-{worker}')
    cmd = [CHROME, '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', f'--user-data-dir={prof}',
           f'--virtual-time-budget={15000 + 9000 * len(ids)}', '--dump-dom', url]
    dom = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace').stdout
    m = re.search(r'<pre id="thumbs">(.*?)</pre>', dom, re.S)
    if not m:
        raise SystemExit(f'그림을 받지 못했습니다: {ids}')
    return json.loads(m.group(1).replace('&amp;', '&'))


def path_of(tid):
    return os.path.join(OUT, tid.replace(':', '-') + '.webp')


def work(job):
    worker, ids = job
    size = 0
    for tid, data in render(ids, worker).items():
        im = Image.open(io.BytesIO(base64.b64decode(data.split(',', 1)[1]))).convert('RGBA')
        im.save(path_of(tid), 'WEBP', quality=82, method=6)
        size += os.path.getsize(path_of(tid))
        print(path_of(tid), os.path.getsize(path_of(tid)), flush=True)
    return size


def main():
    # 인자: 만들 id 들(없으면 전부). --missing 을 주면 아직 없는 그림만 만든다
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    ids = args or ([f'm:{m}' for m in MUSCLES] + exercise_ids())
    if '--missing' in sys.argv:
        ids = [i for i in ids if not os.path.exists(path_of(i))]
    os.makedirs(OUT, exist_ok=True)
    workers = 4
    jobs = [(n % workers, ids[i:i + 6]) for n, i in enumerate(range(0, len(ids), 6))]
    from concurrent.futures import ThreadPoolExecutor
    # 같은 크롬 프로필을 두 작업이 함께 쓰지 않게 일꾼마다 차례로 돌린다
    lanes = [[j for j in jobs if j[0] == w] for w in range(workers)]
    with ThreadPoolExecutor(workers) as ex:
        total = sum(ex.map(lambda lane: sum(work(j) for j in lane), lanes))
    print(f'{len(ids)}장, {total / 1e6:.2f} MB')


main()
