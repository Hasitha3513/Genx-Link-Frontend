set -eu
node -e "const fs=require('fs');const rows=fs.readFileSync('modules.txt','utf8').trim().split(/\\r?\\n/).map(s=>s.split('|'));if(rows.length!==30||rows.some(r=>r.length!==14))throw Error('Invalid module catalogue');fs.writeFileSync('dist/catalog.js','const catalog='+JSON.stringify(rows)+';')"
node_modules/.bin/vite build
node_modules/.bin/tailwindcss -i src/shop.css -o dist/shop.css --minify
