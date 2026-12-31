"""Build a local, unsigned VS Code extension with only the declared files."""
import sys, zipfile, json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
src=root/'integrations'/'roo'
version=json.loads((src/'package.json').read_text())['version']
with zipfile.ZipFile(sys.argv[1], 'w', compression=zipfile.ZIP_DEFLATED) as z:
    for f in ['package.json','extension.cjs']:
        z.write(src/f,'extension/'+f)
    z.write(root/'LICENSE','extension/LICENSE.txt')
    z.writestr('[Content_Types].xml','''<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="json" ContentType="application/json"/>
    <Default Extension="cjs" ContentType="application/javascript"/>
    <Default Extension="txt" ContentType="text/plain"/>
    <Default Extension="vsixmanifest" ContentType="text/xml"/></Types>''')
    z.writestr('extension.vsixmanifest',f'''<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
    <Metadata><Identity Language="en-US" Id="agentfocus-roo" Version="{version}" Publisher="agentfocus"/>
    <DisplayName>AgentFocus for Roo Code</DisplayName><Description>Local activity bridge for Windows</Description>
    <Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.85.0"/></Properties></Metadata>
    <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
    <Dependencies/><Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets></PackageManifest>''')
