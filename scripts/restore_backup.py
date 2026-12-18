"""Preview a Studio JSON backup; insert missing content after explicit reauthentication.

Never imports sessions, secrets, media files, or inbox rows. Existing rows stay
unchanged. Run against staging first; --apply asks for administrator credentials.
"""
import argparse
import getpass
import json
import os
import re
from pathlib import Path
from urllib.request import Request,urlopen

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('backup',type=Path)
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    data=json.loads(args.backup.read_text(encoding='utf-8'))
    if data.get('format')!='larina-portfolio-v2':raise ValueError('Unknown backup format')
    items=data.get('content',[])
    if not isinstance(items,list):raise ValueError('Invalid content list')
    print(f'Preview: {len(items)} content items; existing (kind,slug) rows will be skipped.')
    print('Inbox, media binaries, authentication, secrets and password hashes are not restored.')
    print('Protected articles are restored as private drafts and require a new password.')
    if not args.apply:return
    url=os.environ.get('SUPABASE_URL','').rstrip('/')
    key=os.environ.get('SUPABASE_PUBLISHABLE_KEY','')
    if not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',url) or not key.startswith('sb_publishable_'):raise ValueError('Dedicated HTTPS project URL and Publishable Key required')
    print('Target:',url)
    if input('Type INSERT MISSING to confirm this exact target: ')!='INSERT MISSING':return
    email=input('Administrator email: ').strip();password=getpass.getpass('Administrator password: ')
    token=None
    def api(path,payload,prefer=None):
        headers={'apikey':key,'Content-Type':'application/json'}
        if token:headers['Authorization']='Bearer '+token
        if prefer:headers['Prefer']=prefer
        with urlopen(Request(url+path,data=json.dumps(payload).encode(),headers=headers,method='POST'),timeout=30) as response:
            body=response.read()
            return json.loads(body) if body else None
    session=api('/auth/v1/token?grant_type=password',{'email':email,'password':password});password=''
    token=session['access_token']
    try:
        factors=[f for f in session.get('user',{}).get('factors',[]) if f.get('factor_type')=='totp' and f.get('status')=='verified']
        if factors:
            factor_id=factors[0]['id']
            challenge=api('/auth/v1/factors/'+factor_id+'/challenge',{})
            code=getpass.getpass('TOTP code: ')
            verified=api('/auth/v1/factors/'+factor_id+'/verify',{'challenge_id':challenge['id'],'code':code})
            token=verified['access_token'];code=''
        if api('/rest/v1/rpc/is_admin',{}) is not True:raise ValueError('Authorized administrator required; MFA accounts should use a verified backend restore session')
        columns={'id','kind','slug','title','summary','body','data','status','visibility','published_at','sort_order','stage','category','tags','featured','show_in_list','announce','allow_index','allow_share','seo_title','seo_description','cover_url','author_name'}
        for item in items:
            row={k:v for k,v in item.items() if k in columns}
            if row.get('visibility')=='password_protected':row.update(status='draft',visibility='private',published_at=None)
            api('/rest/v1/content_items?on_conflict=kind,slug',row,'resolution=ignore-duplicates')
        print('Insert-missing pass completed. Verify counts, content and attachments before publication.')
    finally:
        try:api('/auth/v1/logout',{})
        finally:token=None

if __name__=='__main__':main()
