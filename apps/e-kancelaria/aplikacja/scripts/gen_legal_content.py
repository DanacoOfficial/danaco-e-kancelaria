# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
import os, glob

md_dir = 'src/data/legal/md'
out_file = 'src/data/legal/content.ts'

files = sorted(glob.glob(os.path.join(md_dir, '*.md')))

lines = ['// Auto-generated from markdown sources', 'export const legalContent: Record<string, string> = {']

for f in files:
    panel_id = os.path.splitext(os.path.basename(f))[0]
    with open(f, 'r', encoding='utf-8') as fh:
        content = fh.read()
    # Escape backticks and ${} for JS template literals
    content = content.replace(chr(92), chr(92)+chr(92))  # backslash
    content = content.replace('`', chr(92)+'`')  # backtick
    content = content.replace('${', chr(92)+'${')  # template literal
    lines.append('  "' + panel_id + '": `' + content + '`,')
    lines.append('')

lines.append('};')
lines.append('')

with open(out_file, 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(lines))

print(f'Generated {len(files)} entries')
