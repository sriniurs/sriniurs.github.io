"""Render the daily queue's painted link previews without altering card art."""
import hashlib
import re
from io import BytesIO
from pathlib import Path

WIDTH, HEIGHT = 1200, 630
RENDER_VERSION = b'painted-preview-v1'
GENERATED = re.compile(r'illustrated-[0-9a-f]{12}-og-share\.jpg\Z')
FONT = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')


def dedicated_override(image):
    """Keep a distinctly named, explicitly selected custom share illustration."""
    return (image is not None and image.name not in
            {'og.png', 'og-share.jpg', 'card-cover.jpg', 'cover.jpg'}
            and not GENERATED.fullmatch(image.name))


def rendered_share(path, hook=''):
    """Export full-bleed art, optionally adding a short editorial hook."""
    cover = next((path.with_name(name) for name in ('card-cover.jpg', 'cover.jpg')
                  if path.with_name(name).is_file()), None)
    if cover is None:
        return None

    from PIL import Image, ImageDraw, ImageFont, ImageOps
    hook = ' '.join(hook.split()) if isinstance(hook, str) else ''
    if len(hook) > 55 or len(hook.split()) > 9:
        print(f'social_preview: omitted overlong hook for {path}')
        hook = ''
    source = cover.read_bytes()
    digest = hashlib.sha256(RENDER_VERSION + b'\0' + hook.encode() + b'\0' + source)
    share = path.with_name(f'illustrated-{digest.hexdigest()[:12]}-og-share.jpg')
    if share.is_file():
        return share

    with Image.open(BytesIO(source)) as opened:
        photo = ImageOps.fit(ImageOps.exif_transpose(opened).convert('RGB'),
                             (WIDTH, HEIGHT), Image.Resampling.LANCZOS)

    if hook:
        draw = ImageDraw.Draw(photo)
        size = 53
        max_line = 610
        while size >= 32:
            font = (ImageFont.truetype(str(FONT), size) if FONT.is_file()
                    else ImageFont.load_default(size=size))
            lines = ['']
            for word in hook.split():
                new = (lines[-1] + ' ' + word).strip()
                if lines[-1] and draw.textlength(new, font=font) > max_line:
                    lines.append(word)
                else:
                    lines[-1] = new
            if len(lines) <= 2 and all(draw.textlength(s, font=font) <= max_line for s in lines):
                break
            size -= 2
        else:
            lines = []
            print(f'social_preview: omitted hook that did not fit for {path}')

        if lines:
            x, bottom, pad = 51, 579, 24
            advance = size + 9
            top = bottom - len(lines) * advance - 2 * pad + 8
            right = x + int(max(draw.textlength(s, font=font) for s in lines)) + 2 * pad + 8
            draw.rounded_rectangle((x, top, right, bottom), radius=17,
                                   fill='#12383a', outline='#e0a64d', width=3)
            for index, line in enumerate(lines):
                draw.text((x + pad, top + pad + index * advance), line, font=font,
                          fill='#fff2d6', anchor='lt')

    temp = share.with_suffix('.tmp')
    photo.save(temp, format='JPEG', quality=90, optimize=True)
    temp.replace(share)
    return share
