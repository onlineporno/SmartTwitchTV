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

//Lazy chat modules: the heavy chat files are only needed when a stream is opened.
//At startup these small stubs replace the chat files and the real code is injected
//synchronously on the first chat access (stream open, chat highlights, latency callback).

var Main_ChatFiles = [
    'specific/ChatLive.js',
    'specific/ChatLiveControls.js',
    'specific/ChatVod.js',
    'thirdparty/irc-message.js',
    'thirdparty/kapchat.js'
];

var Main_ChatLoading = false;
var Main_ChatReady = false;
var Main_ChatPreinitPending = false;

//Placeholders for chat variables that can be touched before the chat modules are loaded
var Chat_div = [null, null];
var Chat_Id = [];
var Chat_offset = 0;
var Chat_fakeClock = 0;
var Chat_title = '';
var Chat_Messages = [[], []];
var ChatLive_Messages = [];
var ChatLive_Latency = [0, 1];
var ChatLive_loaded = [false, false];
var ChatLive_selectedChannel_id = [];
var ChatLive_FollowState = [];
var ChatLive_Playing = true;
var ChatLive_LineAddCounter = [0, 0];
var extraEmotes = {};
var emojis = [];
var userEmote = {};
var cheers = {};
var OptionsShowObj = {};

function Main_ChatLoad() {
    if (Main_ChatReady) return true;
    if (Main_ChatLoading) return false;

    Main_ChatLoading = true;

    var i,
        allLoaded = true;

    for (i = 0; i < Main_ChatFiles.length; i++) {
        if (!Main_LoadScriptSync(Main_ChatFiles[i])) allLoaded = false;
    }

    Main_ChatLoading = false;
    Main_ChatReady = allLoaded;

    if (Main_ChatReady) {
        Main_ChatPreinitPending = false;
        //Chat_Preinit and ChatLiveControls_OptionsUpdate_defautls are the real ones now
        Chat_Preinit();
        ChatLiveControls_OptionsUpdate_defautls();
    }

    return Main_ChatReady;
}

//The real functions replace the stubs once the chat files are loaded
var ChatLazy_ChatInit = Chat_Init;
var ChatLazy_ChatLiveInit = ChatLive_Init;
var ChatLazy_ChatSetHighlights = Chat_SetHighlights;
var ChatLazy_ChatLiveSetLatency = ChatLive_SetLatency;

//Entry points that must have the real chat code loaded
function Chat_Init() {
    Main_ChatLoad();
    if (Main_ChatReady && Chat_Init !== ChatLazy_ChatInit) return Chat_Init.apply(this, arguments);
}

function ChatLive_Init() {
    Main_ChatLoad();
    if (Main_ChatReady && ChatLive_Init !== ChatLazy_ChatLiveInit) return ChatLive_Init.apply(this, arguments);
}

function Chat_SetHighlights() {
    Main_ChatLoad();
    if (Main_ChatReady && Chat_SetHighlights !== ChatLazy_ChatSetHighlights)
        return Chat_SetHighlights.apply(this, arguments);
}

function ChatLive_SetLatency() {
    Main_ChatLoad();
    if (Main_ChatReady && ChatLive_SetLatency !== ChatLazy_ChatLiveSetLatency)
        return ChatLive_SetLatency.apply(this, arguments);
}

//Chat_Preinit is called at startup, the real initialization runs right after the chat files are loaded
function Chat_Preinit() {
    if (Main_ChatReady) return;
    Main_ChatPreinitPending = true;
}

//Options defaults are needed by the main strings routine before the chat code is loaded
function ChatLiveControls_OptionsUpdate_defautls() {
    OptionsShowObj.keyboard_options = {};
    OptionsShowObj.keyboard_options.defaultValue = Main_getItemInt('keyboard_options', 1);
    OptionsShowObj.emote_sorting = {};
    OptionsShowObj.emote_sorting.defaultValue = Main_getItemInt('emote_sorting', 0);
    OptionsShowObj.force_show_chat_write = {};
    OptionsShowObj.force_show_chat_write.defaultValue = Main_getItemInt('force_show_chat_write', 1);
}

//No-op stubs for calls that only matter while a chat is already active
function Chat_Clear() {}
function Chat_Disable() {}
function Chat_NoVod() {}
function Chat_Pause() {}
function Chat_Play() {}
function Chat_StartFakeClockInterval() {}
function ChatLive_checkFallowSuccessUpdate() {}
function ChatLive_checkShared() {}
function ChatLive_Clear() {}
function ChatLive_loadChattersCheckTypeRun() {}
function ChatLive_MessagesRunAfterPause() {}
function ChatLive_Switch() {}
function ChatLive_UpdateLatency() {}
function ChatLiveControls_ChooseChat() {}
function ChatLiveControls_EmotesEvent() {}
function ChatLiveControls_handleKeyDown() {}
function ChatLiveControls_Hide() {}
function ChatLiveControls_KeyboardEvent() {}
function ChatLiveControls_OptionsKeyDown() {}
function ChatLiveControls_Show() {}
function ChatLiveControls_ShowChooseChat() {}
