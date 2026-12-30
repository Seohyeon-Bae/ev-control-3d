import argparse,base64,hashlib,json,os,shutil
from pathlib import Path
w=Path(__file__).resolve().parent
ap=argparse.ArgumentParser(description='Build the simulator HTML.')
ap.add_argument('--web',metavar='DIR',help='write DIR/index.html with external hashed assets in DIR/media/ and DIR/assets/')
ap.add_argument('--out',metavar='PATH',help='path of the self-contained offline HTML (default preview.html; with --web it is written only if given)')
args=ap.parse_args()
def read(n):return (w/n).read_text(encoding='utf-8-sig')
sheet_ver={}
if (w/'sheets').exists():
 for _f in sorted((w/'sheets').glob('*.*')):
  sheet_ver[_f.name]=hashlib.sha256(_f.read_bytes()).hexdigest()[:8]
if (w/'EV_Circuit.pdf').exists():
 sheet_ver['EV_Circuit.pdf']=hashlib.sha256((w/'EV_Circuit.pdf').read_bytes()).hexdigest()[:8]
engine_path=(w/'plc/plc_engine.js') if (w/'plc/plc_engine.js').exists() else (w/'../sim/src/plc_engine.js')
def build_app(scene_val,pouch_desk_expr,pouch_room_expr,pouch_thumb_expr):
 app='const LOCKS='+read('locks.json')+',FLEX='+read('flex.json')+',META='+read('parts.json')+',GALLERY='+read('gallery.json')+',CATALOG_SHEETS='+(read('catalog_sheets.json') if (w/'catalog_sheets.json').exists() else '{"overview":{},"sheets":[]}')+',SHEET_VER='+json.dumps(sheet_ver,separators=(',',':'))+',GUIDE_MEDIA=/*GUIDE_MEDIA*/,DATA='+json.dumps(scene_val)+';\n'+(read('i18n.js')+'\n' if (w/'i18n.js').exists() else '')+read('app.js').replace('/*LEGENDS*/',read('labels.js'))+read('studio.js')+'\n'+read('render.js')+'\nconst SOUNDS='+read('samples.json')+';\n'+read('sound.js')+'\n'+read('physics.js')+read('panel.js').replace('/*FOOT*/',read('throttle.js'))+';\nconst ENDS='+read('wire_ends.json')+',LUGENDS='+(read('lug_ends.json') if (w/'lug_ends.json').exists() else '[]')+';\n'+'\n'.join(read(n+'.js') for n in ['bench_kit','bench_pro_tools','bench_props','bench_litter','pouch_tool_ops','pouch_view','circuits','patchbay','performance','lab','covers','boxes','sockets','silhouette','devices','arcs','ui','plc','toolbar','catalog','fusefx','closeup','mobile_ui','principles_live','principles','principles_labs_b','principles_theory','guide_settings'] if (w/(n+'.js')).exists())
 app='\n'.join(read('plc/'+n+'.js') for n in ['ladder_core','ladder_view','ladder_edit','ladder_lint'])+'\n'+app
 app=read('operators.js')+'\nconst BOXLIDS='+read('box_lids.json')+',BOXENDS='+read('box_ends.json')+';\nconst OPERATORS='+read('operator_anchors.json')+';\n'+app
 app='const THREADS='+(read('threads.json') if (w/'threads.json').exists() else '[]')+';\n'+app
 app="const GUIDES="+read('guides.json')+";\n"+app
 app='const POUCH_DESK=['+pouch_desk_expr+'];\nconst POUCH_ROOM=['+pouch_room_expr+'];\n'+app
 app='const POUCH_THUMB='+pouch_thumb_expr+';\n'+app
 return app
media_text=read('guide_media.json') if (w/'guide_media.json').exists() else '{}'
def page(media,app):
 app=app.replace('/*GUIDE_MEDIA*/',media,1)
 out=read('index.html').replace('<button id="move">Move parts</button>','<button id="move">Move parts</button><button id="lid" title="Duct lid">Duct closed</button>')
 out=out.replace('/*STYLE*/',(read('style.css')+read('lab.css')+read('mobile.css')+read('closeup.css')+read('plc/ladder_view.css')+read('plc/ladder_edit.css')+(read('guide_settings.css') if (w/'guide_settings.css').exists() else '')+(read('principles.css') if (w/'principles.css').exists() else '')+(read('pouch_view.css') if (w/'pouch_view.css').exists() else '')+(read('theme_light.css') if (w/'theme_light.css').exists() else '')).replace('/*FONT*/',base64.b64encode((w/'ui.woff2').read_bytes()).decode()))
 for tag,src in [('LICENSE','/*'+read('LICENSE')+'*/'),('THREE',read('three.min.js')),('ENGINE',engine_path.read_text(encoding='utf-8-sig')),('LIVE',app)]:
  out=out.replace('/*'+tag+'*/',src.replace('</script','<\\/script'))
 return out
def size(text):return len(text.replace('\n',os.linesep).encode('utf8'))
if args.out or not args.web:
 inline_app=build_app(
  base64.b64encode((w/'scene.gz').read_bytes()).decode(),
  ','.join("'data:image/webp;base64,"+base64.b64encode((w/n).read_bytes()).decode()+"'" for n in ('pouch_desk.webp','pouch_desk_relief.webp') if (w/n).exists()),
  ','.join("'data:"+('image/webp' if n.endswith('webp') else 'application/octet-stream')+";base64,"+base64.b64encode((w/n).read_bytes()).decode()+"'" for n in ('pouch_room_colour.webp','pouch_room_relief.webp','pouch_room.bin') if (w/n).exists()),
  "'"+('data:image/jpeg;base64,'+base64.b64encode((w/'pouch_thumb.jpg').read_bytes()).decode() if (w/'pouch_thumb.jpg').exists() else '')+"'"
 )
 inline=page(media_text,inline_app)
 dest=Path(args.out).resolve() if args.out else w/'preview.html'
 dest.parent.mkdir(parents=True,exist_ok=True)
 dest.write_text(inline,encoding='utf8')
 print(dest,dest.stat().st_size)
if args.web:
 site=Path(args.web).resolve()
 clips=site/'media'
 assets=site/'assets'
 clips.mkdir(parents=True,exist_ok=True)
 assets.mkdir(parents=True,exist_ok=True)
 media=json.loads(media_text)
 media_files={}
 PREFIXES=(
  ('data:video/mp4;base64,','.mp4'),
  ('data:image/webp;base64,','.webp'),
  ('data:image/png;base64,','.png'),
  ('data:image/jpeg;base64,','.jpg'),
 )
 for key,value in list(media.items()):
  if not isinstance(value,str):continue
  for pref,ext in PREFIXES:
   if not value.startswith(pref):continue
   raw=base64.b64decode(value[len(pref):],validate=True)
   if ext=='.mp4' and raw[4:8]!=b'ftyp':raise SystemExit(key+': not an MP4 file')
   name=key+ext
   (clips/name).write_bytes(raw)
   media_files[name]=len(raw)
   media[key]='media/'+name+'?v='+hashlib.sha256(raw).hexdigest()[:8]
   break
 for old in clips.iterdir():
  if old.is_file() and old.name not in media_files:
   old.unlink()
   print('removed stale media',old.name)
 asset_files={}
 def emit_asset(src_name,out_name=None):
  p=w/src_name
  if not p.exists():return ''
  raw=p.read_bytes()
  on=out_name or src_name
  (assets/on).write_bytes(raw)
  asset_files[on]=len(raw)
  return 'assets/'+on+'?v='+hashlib.sha256(raw).hexdigest()[:8]
 scene_url='url:'+emit_asset('scene.gz','scene.evz')
 pd_urls=[emit_asset(n) for n in ('pouch_desk.webp','pouch_desk_relief.webp') if (w/n).exists()]
 pr_urls=[emit_asset(n) for n in ('pouch_room_colour.webp','pouch_room_relief.webp','pouch_room.bin') if (w/n).exists()]
 pt_url=emit_asset('pouch_thumb.jpg') if (w/'pouch_thumb.jpg').exists() else ''
 for old in assets.iterdir():
  if old.is_file() and old.name not in asset_files:
   old.unlink()
   print('removed stale asset',old.name)
 web_app=build_app(
  scene_url,
  ','.join(json.dumps(u) for u in pd_urls),
  ','.join(json.dumps(u) for u in pr_urls),
  json.dumps(pt_url)
 )
 web=page(json.dumps(media,ensure_ascii=False,separators=(',',':')),web_app)
 scene_rel=scene_url[4:]
 web=web.replace('</head>',f'<link rel="preload" as="fetch" href="{scene_rel}" crossorigin></head>',1)
 (site/'index.html').write_text(web,encoding='utf8')
 print(f'web index.html    {(site/"index.html").stat().st_size:>12,} bytes  ({site/"index.html"})')
 print(f'external media    {sum(media_files.values()):>12,} bytes in {len(media_files)} files')
 print(f'external assets   {sum(asset_files.values()):>12,} bytes in {len(asset_files)} files')

if args.web:
 site=Path(args.web).resolve()
 for d in ('photos','thumbs','sheets'):
  if (w/d).exists():
   dst=site/d
   if dst.exists(): shutil.rmtree(dst)
   shutil.copytree(w/d,dst)
 for f in ('EV_Circuit.pdf','vercel.json','patch_notes.html'):
  if (w/f).exists(): shutil.copy2(w/f,site/f)
