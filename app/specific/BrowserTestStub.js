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

//BrowserTest is only used when the web app runs outside of the Android app (browser debugging player).
//On the Android/TV app the embed player is removed and the real BrowserTest.js is never loaded.

var yOnwheel = 0;
var OnwheelId;
var OnClickId;
var OnDuploClick;

var player_embed;
var clip_player = null;
var clip_embed = null;
var player_embed_clicks = null;
var scene2_click = null;
var enable_embed = false;

var embedPlayer = null;
var BrowserTestStartPlayingId;
var BrowserTestStartSetQualityId;
var BrowserTestVideoSizes = [0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6];
var embedWidth;
var embedheight;

function BrowserTestFun() {
    if (Main_IsOn_OSInterface) {
        Main_RemoveElement(Main_getElementById('clip_embed'));
        Main_RemoveElement(Main_getElementById('player_embed_clicks'));
        return;
    }

    //Full browser test player is only needed in a browser, load it on demand
    Main_LoadScriptAsync('specific/BrowserTest.js', function (ok) {
        if (ok) BrowserTestFun();
    });
}

function BrowserTestSetStrings() {
    Main_textContent('scene2_click_0_text_title', STR_GO_FULL);
    Main_textContent('scene2_click_1_text_title', STR_CHAT_SHOW);
    Main_textContent('scene2_click_2_text_title', STR_CHAT_POS);
    Main_textContent('scene2_click_3_text_title', STR_CHAT_SIZE);
    Main_textContent('scene2_click_4_text_title', STR_CHAT_SIDE);
    Main_innerHTML('button_full_screen_text', STR_GO_FULL + STR_BR + STR_GO_FULL_HELP);
    Main_textContent('feed_refresh_button_text_title', STR_REFRESH);

    Main_IconLoad('exit_player', 'icon-return', STR_CLICK_EXIT);

    if (!Main_IsOn_OSInterface) {
        Main_IconLoad('twitch-embed_exit', 'icon-return', STR_CLICK_EXIT);
    }
}

function BrowserTestSetVideoSize() {}
function BrowserTestPlayerEnded() {}
function BrowserTestStartLive() {}
function BrowserTestStartVod() {}
function BrowserTestStartClip() {}
function BrowserTestClipSpeed() {}
function BrowserTestStopClip() {}
