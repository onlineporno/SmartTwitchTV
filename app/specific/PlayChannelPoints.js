/*
 * Copyright (c) 2017–present Felipe de Leon <fglfgl27@gmail.com>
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
//Reports live watch time to Twitch the same way the web player does, so watching here
//counts for Channel Points and watch streaks. It only runs while the main live player is
//actually playing, one event per minute, for the logged in user.
//The bonus chest and drops are claimed by PlayAutoClaim.js.
var PlayChannelPoints_IntervalId = null;
var PlayChannelPoints_SpadeUrl = null;
var PlayChannelPoints_Channel = null;
var PlayChannelPoints_DiscoveryId = 0;
var PlayChannelPoints_IntervalMs = 60000;

//Read the stream data on every call, when a stream is opened from a link or notification
//the ids are only filled after the stream info request ends, and they change if the live restarts
function PlayChannelPoints_GetStream() {
    if (!Play_isOn || !Play_data || !Play_data.data || !AddUser_UserHasToken() || !AddUser_UsernameArray[0].id) return null;

    var data = Play_data.data;

    if (!data[6] || !data[7] || !data[14]) return null;

    return {
        login: data[6] + '',
        broadcast_id: data[7] + '',
        channel_id: data[14] + ''
    };
}

//Called every time the player starts, quality changes and reloads of the same channel
//must not restart the timer or a minute would be lost each time
function PlayChannelPoints_Start() {
    var channel = Play_data && Play_data.data ? Play_data.data[6] : null;

    if (PlayChannelPoints_IntervalId && channel === PlayChannelPoints_Channel) return;

    PlayChannelPoints_Stop();
    PlayChannelPoints_Channel = channel;

    if (!PlayChannelPoints_SpadeUrl) PlayChannelPoints_DiscoverSpadeUrl();

    PlayChannelPoints_IntervalId = Main_setInterval(PlayChannelPoints_SendMinuteWatched, PlayChannelPoints_IntervalMs, PlayChannelPoints_IntervalId);

    PlayStreak_Open();
}

function PlayChannelPoints_Stop() {
    Main_clearInterval(PlayChannelPoints_IntervalId);
    PlayStreak_Close();

    PlayChannelPoints_IntervalId = null;
    PlayChannelPoints_Channel = null;
    PlayChannelPoints_DiscoveryId++;
}

function PlayChannelPoints_DiscoverSpadeUrl() {
    var stream = PlayChannelPoints_GetStream();

    if (!stream) return;

    FullxmlHttpGet(
        'https://www.twitch.tv/' + encodeURIComponent(stream.login),
        null,
        PlayChannelPoints_PageSuccess,
        noop_fun,
        0,
        ++PlayChannelPoints_DiscoveryId,
        null,
        null
    );
}

function PlayChannelPoints_PageSuccess(obj, key, id) {
    if (id !== PlayChannelPoints_DiscoveryId || obj.status !== 200) return;

    var match = obj.responseText.match(/https:\/\/[\w.-]+\/config\/settings\.[\w.-]+\.js/);

    if (match) FullxmlHttpGet(match[0], null, PlayChannelPoints_SettingsSuccess, noop_fun, key || 0, id, null, null);
}

function PlayChannelPoints_SettingsSuccess(obj, key, id) {
    if (id !== PlayChannelPoints_DiscoveryId || obj.status !== 200) return;

    var match = obj.responseText.match(/"(?:beacon_url|spade_url)":"(.*?)"/);

    if (match && match[1]) PlayChannelPoints_SpadeUrl = match[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');

    key = key || 0;
}

function PlayChannelPoints_SendMinuteWatched() {
    if (!Play_isOn) {
        PlayChannelPoints_Stop();
        return;
    }

    //Don't count while paused, on the end dialog or with the app in background
    if (Main_isStopped || !Play_Playing || !Play_isPlaying()) return;

    var stream = PlayChannelPoints_GetStream();

    if (!stream) return;

    PlayAutoClaim_Tick(stream.channel_id);
    PlayStreak_Open();

    if (!PlayChannelPoints_SpadeUrl) {
        PlayChannelPoints_DiscoverSpadeUrl();
        return;
    }

    var payload = [
        {
            event: 'minute-watched',
            properties: {
                channel_id: stream.channel_id,
                broadcast_id: stream.broadcast_id,
                channel: stream.login,
                user_id: parseInt(AddUser_UsernameArray[0].id, 10),
                player: 'site',
                location: 'channel',
                live: true
            }
        }
    ];

    FullxmlHttpGet(
        PlayChannelPoints_SpadeUrl,
        [['Content-Type', 'application/x-www-form-urlencoded']],
        PlayChannelPoints_SendSuccess,
        noop_fun,
        0,
        PlayChannelPoints_DiscoveryId,
        'POST',
        'data=' + encodeURIComponent(btoa(JSON.stringify(payload)))
    );
}

function PlayChannelPoints_SendSuccess(obj) {
    if (obj.status === 404 || obj.status === 410) PlayChannelPoints_SpadeUrl = null;
}
