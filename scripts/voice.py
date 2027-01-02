# /// script
# requires-python = ">=3.12"
# dependencies = ["onnxruntime", "numpy", "huggingface_hub", "fastthaig2p @ https://github.com/awslabs/FastThaiG2P/archive/e739b07101fe4bd62ed2efb48361b7680bc3d330.zip"]
# ///
"""Records every Thai text in the app into public/voice.bin, and private/say.json into private/voice/.
Usage: uv run scripts/voice.py [--all]. Needs ffmpeg and node. Only new or changed texts are recorded, unless --all.
Use --all after changing SPOKEN."""
import json, re, struct, subprocess, sys
from pathlib import Path
import numpy as np, onnxruntime
from fastthaig2p import G2P, ipa_to_kokoro
from huggingface_hub import hf_hub_download

MODEL, REV, RATE = 'pythainlp/MakHamTTS', 'cd812941e8848bffe0dcc9182720ba7cc8ddd13e', 24000
OUT = Path('public/voice.bin')
# Words the pronunciation step gets wrong: it spells นม (milk) as letters and gives ถั่วลิสง (peanut) another tone.
# Read the printed sounds after every new text, above all on the allergy cards.
SPOKEN = {'โอ้เอ๋ว': 'ʔoː↘ ʔeːw↗', 'นม': 'nom→', 'กลูเตน': 'kluː→.teːn→', 'ถั่วลิสง': 'tʰua↓.li↑.soŋ↗', 'ฮ้อง': 'hɔːŋ↑'}
# Not inside ขนม or กินมัง, which hold the same letters as นม.
FIXED = re.compile('(' + '|'.join(f'(?<!ข){w}(?!ั)' for w in SPOKEN) + ')')

get = lambda f: hf_hub_download(MODEL, 'fastthaig2p_model/' + f, revision=REV)
session = onnxruntime.InferenceSession(get('kokoro_thai.onnx'), providers=['CPUExecutionProvider'])
vocab = json.load(open(get('config.json')))['vocab']
styles = {'f': np.load(get('newvoice_female.npy')), 'm': np.load(get('newvoice_male.npy'))}
g2p = G2P()

def sounds_of(phrase):
    return ' '.join(SPOKEN.get(x) or ipa_to_kokoro(g2p.convert(x)).strip() for x in FIXED.split(phrase) if x)

def record(text, voice):
    sounds = ', '.join(sounds_of(x) for x in text.split())  # Thai puts a space where the voice should pause.
    unknown = {c for c in sounds if c not in vocab}
    if unknown: raise SystemExit(f'{text}: no sound for {unknown}')
    # Without an ending mark the male voice adds a stray syllable after ครับ, and short phrases slur.
    ids = [0, *(vocab[c] for c in sounds + '!'), 0]
    audio = np.asarray(session.run(None, {'input_ids': np.array([ids]), 'ref_s': styles[voice][len(ids) - 2].reshape(1, 256).astype(np.float32), 'speed': np.array([0.9], np.float32)})[0]).reshape(-1)
    audio = audio * min(0.13 / np.sqrt(np.mean(audio ** 2)), 0.95 / np.abs(audio).max())
    # Phones and Bluetooth speakers swallow the first moments while the output wakes up.
    audio = np.concatenate([np.zeros(int(0.12 * RATE)), audio, np.zeros(int(0.1 * RATE))]).astype('<f4')
    print(f'{voice} {text}  {sounds}')
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', '-f', 'mp3', '-'], input=audio.tobytes(), capture_output=True, check=True).stdout

old = {}
if OUT.exists() and '--all' not in sys.argv:
    raw = OUT.read_bytes(); start = 4 + struct.unpack('<I', raw[:4])[0]
    old = {(name, text): raw[start + at:start + at + size] for name, (at, size, text) in json.loads(raw[4:start]).items()}
wanted = json.loads(subprocess.run(['node', '-e', "import('./src/data/spoken.ts').then((m) => console.log(JSON.stringify(m.recordings())))"], capture_output=True, check=True).stdout)
index, body = {}, b''
for name, text in wanted:
    clip = old.get((name, text)) or record(text, name[0])
    index[name] = [len(body), len(clip), text]; body += clip
head = json.dumps(index, ensure_ascii=False, separators=(',', ':')).encode()
OUT.write_bytes(struct.pack('<I', len(head)) + head + body)
print(f'{len(index)} recordings, {OUT.stat().st_size / 1e6:.2f} MB')

private = Path('private/say.json')
if private.exists():
    Path('private/voice').mkdir(exist_ok=True)
    for stay, text in json.loads(private.read_text()).items():
        Path(f'private/voice/{stay}.mp3').write_bytes(record(text, 'f'))
