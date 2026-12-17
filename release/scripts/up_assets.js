const fs = require('fs');
const path = require('path');
const tools = require('./tools');
require('shelljs/global');

const assetDir = 'apk/app/src/main/assets';

function minifyCssFile(cssPath) {
    const CleanCSS = require('clean-css');
    const input = fs.readFileSync(cssPath, 'utf8');
    const result = new CleanCSS({ level: 1 }).minify(input);

    if (result.errors && result.errors.length) {
        throw new Error('CSS minify error: ' + result.errors.join('; '));
    }

    fs.writeFileSync(cssPath, result.styles, 'utf8');
}

async function bundleApp(appDir) {
    const { minify } = require('terser');
    const indexPath = path.join(appDir, 'index.html');
    let html = fs.readFileSync(indexPath, 'utf8');

    //Collect all local deferred scripts in the same order as index.html
    const scriptTag = /^[ \t]*<script src="([^"]+)" defer><\/script>\r?\n/gm;
    const sources = [];
    let match;

    while ((match = scriptTag.exec(html)) !== null) {
        if (!/^(https?:)?\/\//.test(match[1])) sources.push(match[1]);
    }

    if (!sources.length) throw new Error('No local scripts found in index.html');

    const code = sources.map(src => fs.readFileSync(path.join(appDir, src), 'utf8')).join('\n;\n');

    const result = await minify(code, {
        compress: true,
        mangle: false,
        format: { comments: false }
    });

    if (!result || !result.code) throw new Error('JS minify failed');

    fs.writeFileSync(path.join(appDir, 'app.min.js'), result.code, 'utf8');

    let inserted = false;

    html = html.replace(scriptTag, (full, src) => {
        if (/^(https?:)?\/\//.test(src)) return full;
        if (!inserted) {
            inserted = true;
            return '        <script src="app.min.js" defer></script>\n';
        }
        return '';
    });

    fs.writeFileSync(indexPath, html, 'utf8');

    //The bundled scripts are now inside app.min.js, remove the loose copies from the APK assets
    sources.forEach(src => {
        const file = path.join(appDir, src);
        if (fs.existsSync(file)) fs.unlinkSync(file);
    });

    console.log('Bundled ' + sources.length + ' scripts into app.min.js (' + result.code.length + ' bytes)');
}

function clean() {
    sed('-i', 'LoadFromAssets = true', 'LoadFromAssets = false', 'apk/app/src/main/java/com/fgl27/twitch/Constants.java');

    tools.deleteFolderSync(assetDir);

    console.log('Clean assets run');
}

async function set() {
    sed('-i', 'LoadFromAssets = false', 'LoadFromAssets = true', 'apk/app/src/main/java/com/fgl27/twitch/Constants.java');

    //prepare folders
    tools.deleteFolderSync(assetDir);
    tools.mkdirSync(assetDir);
    tools.mkdirSync(assetDir + '/release/githubio/css');
    tools.mkdirSync(assetDir + '/release/githubio/images');

    //copy files
    tools.copySync('app/', assetDir + '/app');
    tools.copySync('release/githubio/css/', assetDir + '/release/githubio/css/');
    tools.copyFileSync('release/githubio/images/favicon.png', assetDir + '/release/githubio/images/favicon.png');

    //Optimize the web app assets copied into the APK, the source app/ folder stays readable
    minifyCssFile(path.join(assetDir, 'app', 'style.css'));
    await bundleApp(path.join(assetDir, 'app'));

    console.log('Set assets run');
}

async function run() {
    const args = process.argv.slice(2);

    if (args[0] === 'clean') {
        clean();
        return;
    }

    await set();
}

run().catch(e => {
    console.error(e);
    process.exit(1);
});
