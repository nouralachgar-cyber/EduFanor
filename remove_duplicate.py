with open('server/controllers/authController.js', 'r') as f:
    lines = f.readlines()
# Keep lines 1-489 (0-indexed: 0-488) and lines 493 onwards (0-indexed: 492+)
with open('server/controllers/authController.js', 'w') as f:
    f.writelines(lines[:489])
    f.writelines(lines[493:])
print('Done, removed duplicate getMe at lines 490-492')