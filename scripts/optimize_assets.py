"""Create lightweight derivatives; never overwrite author-supplied originals."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent


def optimize():
    brand = ROOT / 'static/images/brand'
    brand.mkdir(parents=True, exist_ok=True)
    avatar = Image.open(ROOT / 'asset/icon.webp').convert('RGBA')
    avatar.thumbnail((360, 460))
    avatar.save(brand / 'avatar.webp', quality=85, method=6)
    for folder in ['research', 'profile', 'projects/captures']:
        for source in (ROOT / 'static/images' / folder).glob('*'):
            if source.suffix.lower() not in {'.jpg', '.png'}:
                continue
            img = Image.open(source).convert('RGB')
            img.thumbnail((1280, 960))
            img.save(source.with_suffix('.webp'), quality=84, method=6)
    image = Image.new('RGB', (1200, 630), '#f7f6f2')
    draw = ImageDraw.Draw(image)
    font_path = Path('C:/Windows/Fonts/segoeui.ttf')
    title = ImageFont.truetype(str(font_path), 59) if font_path.exists() else ImageFont.load_default(size=59)
    small = ImageFont.truetype(str(font_path), 24) if font_path.exists() else ImageFont.load_default(size=24)
    draw.text((75, 70), 'LARINA / RESEARCH & CREATIVE STUDIO', font=small, fill='#344c3b')
    draw.text((75, 215), 'Understanding people.', font=title, fill='#252925')
    draw.text((75, 300), 'Building meaningful systems.', font=title, fill='#344c3b')
    draw.line((75, 485, 1125, 485), fill='#829986', width=2)
    draw.text((75, 525), 'Yen-Yu Chen / Human-centered AI Researcher & Developer', font=small, fill='#68706b')
    image.save(ROOT / 'static/images/og-cover.png', optimize=True)
    print('Optimized avatar:', (brand / 'avatar.webp').stat().st_size, 'bytes')


if __name__ == '__main__':
    optimize()
