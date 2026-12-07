# Dependency-free single-file bundle builder for this project's named ES modules.
from pathlib import Path
import base64, json, posixpath, re, sys
root=Path(__file__).resolve().parents[1]
output=Path(sys.argv[1]) if len(sys.argv)>1 else root/'Rajagala_Play_Offline.html'
asset_root=root/'assets'
mime={'.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}
assets={p.relative_to(asset_root).as_posix():'data:'+mime[p.suffix]+';base64,'+base64.b64encode(p.read_bytes()).decode() for p in asset_root.rglob('*') if p.is_file() and p.suffix in mime}
modules={p.relative_to(root).as_posix():p.read_text() for d in ['js','data','games'] for p in (root/d).glob('*.js')}
script='const __RAJAGALA_STANDALONE__='+json.dumps(assets,separators=(',',':'))+';\nconst __modules=Object.create(null); const __cache=Object.create(null);\nfunction __require(id){if(Object.hasOwn(__cache,id))return __cache[id];if(!__modules[id])throw new Error("Missing game module: "+id);const m={};__cache[id]=m;__modules[id](m);return m;}\n'
for name,source in modules.items():
    def imp(match):
        names,relative=match.groups()
        dep=posixpath.normpath(posixpath.join(posixpath.dirname(name),relative))
        assert dep in modules,dep
        names=re.sub(r'\s+as\s+',':',names)
        return 'const {'+names+'}=__require('+json.dumps(dep)+');'
    source=re.sub(r'^import\s*\{([^}]+)\}\s*from\s*[\'\"]([^\'\"]+)[\'\"];\s*$',imp,source,flags=re.M)
    exports=[]
    def exp(m):
        declaration,variable=m.groups();exports.append(variable);return declaration+' '+variable
    source=re.sub(r'^export\s+((?:async\s+)?function|class|const|let|var)\s+(\w+)',exp,source,flags=re.M)
    source=source.replace("await import('../games/' + this.game.id + '.js')","await Promise.resolve(__require('games/' + this.game.id + '.js'))")
    assert not re.search(r'^\s*(?:import|export)\s',source,re.M),name
    script+='__modules['+json.dumps(name)+']=function(__exports){\n'+source+'\nObject.assign(__exports,{'+','.join(exports)+'});\n};\n'
script+='__require("js/app.js");'
css='\n'.join((root/'css'/f'{f}.css').read_text() for f in ['main','games'])
css=re.sub(r'url\(\.\./assets/([^)]*)\)',lambda m:'url("'+assets[m[1]]+'")',css)
html=(root/'scripts/index.template.html').read_text()
html=re.sub(r'\s*<link rel="(?:manifest|stylesheet)"[^>]*>','',html)
html=html.replace('./assets/icons/crest.svg',assets['icons/crest.svg']).replace('./assets/icons/icon-192.png',assets['icons/icon-192.png'])
html=html.replace('</head>','<style>'+css+'</style></head>')
html=html.replace("  <script>if(location.protocol==='file:'){location.replace('./Rajagala_Play_Offline.html'+location.hash);}</script>\n",'')
def safe(s): return re.sub(r'</script',r'<\\/script',s,flags=re.I)
qr=(asset_root/'vendor/qrcode.js').read_text()
licenses='\n\n'.join((asset_root/name).read_text() for name in ['fonts/Cinzel-OFL.txt','fonts/DM-Sans-OFL.txt','fonts/Noto-Sans-Brahmi-OFL.txt','fonts/Noto-Sans-Sinhala-OFL.txt','vendor/qrcode-LICENSE'])
html=html.replace('<script type="module" src="./js/app.js"></script>','<script>'+safe(qr)+'</script><script>\n'+safe(script)+'\n</script>')
html=html.replace('</body>','<script type="text/plain" id="asset-licenses">'+safe(licenses)+'</script></body>')
output.write_text(html)
if len(sys.argv)==1:
    # On a web host, enable the manifest and offline service worker.
    web_html=html.replace('</head>',"<script>if(/^https?:$/.test(location.protocol)){const l=document.createElement('link');l.rel='manifest';l.href='./manifest.webmanifest';document.head.append(l);}</script></head>")
    (root/'index.html').write_text(web_html)
print(output,output.stat().st_size)
