/*
 * Copyright (c) 2017-present Felipe de Leon <fglfgl27@gmail.com>
 *
 * This file is part of SmartTwitchTV <https://github.com/fgl27/SmartTwitchTV>
 *
 * SmartTwitchTV is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * SmartTwitchTV is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with SmartTwitchTV. If not, see <https://github.com/fgl27/SmartTwitchTV/blob/master/LICENSE>.
 *
 */

//Runtime loader for non critical modules (extra languages, chat, browser test player).
//Assets are local files so a synchronous read is fast and keeps the startup path unchanged.
var Main_LoadedScripts = {};

function Main_LoadScriptSync(url) {
    if (Main_LoadedScripts[url]) return true;

    try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, false);
        xhr.send(null);

        if ((xhr.status === 200 || xhr.status === 0) && xhr.responseText) {
            var script = document.createElement('script');
            script.text = xhr.responseText;
            document.head.appendChild(script);
            Main_LoadedScripts[url] = true;
            return true;
        }
    } catch (e) {
        if (typeof Main_Log === 'function') Main_Log('Main_LoadScriptSync ' + url + ' e ' + e);
        else console.log('Main_LoadScriptSync ' + url + ' e ' + e);
    }

    return false;
}

function Main_LoadScriptAsync(url, callback) {
    if (Main_LoadedScripts[url]) {
        if (callback) callback(true);
        return;
    }

    var script = document.createElement('script');
    script.src = url;
    script.onload = function () {
        Main_LoadedScripts[url] = true;
        if (callback) callback(true);
    };
    script.onerror = function () {
        if (callback) callback(false);
    };
    document.head.appendChild(script);
}
