#!/usr/bin/env python3
import re

with open('server/controllers/authController.js', 'r') as f:
    content = f.read()

# Remove the second newPassword duplicate (lines 591-640 area)
# Match: "const newPassword = async (req, res) => { ... }" that comes after the first one
# and before "// @desc    Verify OTP and create account"
pattern = r'const newPassword = async \(req, res\) => \{[^}]*\}[^]*?//\s*@desc\s*Verify OTP and create account'

match = re.search(pattern, content, re.DOTALL)
if match:
    # Find where the second newPassword starts
    start = match.start()
    # Find the end - it's before "// @desc    Verify OTP and create account"
    end = match.end()
    
    # Actually, let's use a simpler approach: remove from the second "const newPassword" to 
    # just before the verifyOtpAndCreateAccount comment
    lines = content.split('\n')
    new_lines = []
    skip = False
    for i, line in enumerate(lines):
        if line.strip() == 'const newPassword = async (req, res) => {' and i > 450:
            skip = True
            continue
        if skip and '// @desc' in line:
            skip = False
        if not skip:
            new_lines.append(line)
    
    content = '\n'.join(new_lines)
    
    with open('server/controllers/authController.js', 'w') as f:
        f.write(content)
    print('Fixed newPassword duplicate')
else:
    print('Pattern not found, trying alternative')