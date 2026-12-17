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
//Shows a notice when Twitch extends the watch streak of the logged in user, off by default.
//Experimental: it listens to the channel points events of the user on Twitch's Hermes websocket (the web player
//uses the same one), the streak bonus arrives there as a points-earned event with reason WATCH_STREAK.
//If Twitch refuses this connection or changes the event, nothing is shown and nothing else is affected.
//The socket only lives while a live stream plays, PlayChannelPoints opens and closes it.
var PlayStreak_Socket = null;
var PlayStreak_Url = 'wss://hermes.twitch.tv/v1?clientId=';

function PlayStreak_Id() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function PlayStreak_Send(socket, frame) {
    frame.id = PlayStreak_Id();
    frame.timestamp = new Date().toISOString();

    socket.send(JSON.stringify(frame));
}

//Safe to call often, it only connects when the setting is on and there is no live connection
function PlayStreak_Open() {
    if (!Settings_Obj_default('streak_notify') || !AddUser_UserHasToken() || !AddUser_UsernameArray[0].id) return;

    //0 connecting, 1 open
    if (PlayStreak_Socket && PlayStreak_Socket.readyState < 2) return;

    var userId = AddUser_UsernameArray[0].id + '',
        token = AddUser_UsernameArray[0].access_token,
        socket;

    try {
        socket = new WebSocket(PlayStreak_Url + encodeURIComponent(AddCode_backup_client_id));
    } catch (e) {
        return;
    }

    PlayStreak_Socket = socket;

    socket.onopen = function () {
        PlayStreak_Send(socket, {type: 'authenticate', authenticate: {token: token}});
    };

    socket.onmessage = function (event) {
        PlayStreak_OnFrame(socket, userId, event.data);
    };

    socket.onclose = function () {
        if (PlayStreak_Socket === socket) PlayStreak_Socket = null;
    };

    socket.onerror = noop_fun;
}

function PlayStreak_Close() {
    var socket = PlayStreak_Socket;

    PlayStreak_Socket = null;

    if (socket) {
        try {
            socket.close();
        } catch (e) {
            //Nothing to do
        }
    }
}

function PlayStreak_Parse(text) {
    try {
        return JSON.parse(text);
    } catch (e) {
        return null;
    }
}

function PlayStreak_OnFrame(socket, userId, text) {
    var frame = PlayStreak_Parse(text);

    if (!frame) return;

    if (frame.type === 'authenticateResponse') {
        if (frame.error || (frame.authenticateResponse && frame.authenticateResponse.error)) {
            PlayStreak_Close();
            return;
        }

        PlayStreak_Send(socket, {
            type: 'subscribe',
            subscribe: {id: PlayStreak_Id(), type: 'pubsub', pubsub: {topic: 'community-points-user-v1.' + userId}}
        });
    } else if (frame.type === 'notification' && frame.notification && frame.notification.pubsub) {
        PlayStreak_OnEvent(PlayStreak_Parse(frame.notification.pubsub));
    }
}

function PlayStreak_OnEvent(message) {
    //Classic PubSub wraps the event as MESSAGE > data.message, Hermes may send it already unwrapped
    if (message && message.type === 'MESSAGE' && message.data) message = PlayStreak_Parse(message.data.message);

    var gain = message && message.type === 'points-earned' && message.data && message.data.point_gain;

    if (!gain || gain.reason_code !== 'WATCH_STREAK' || !Settings_Obj_default('streak_notify')) return;

    OSInterface_showToast(STR_STREAK_EXTENDED.replace('%x', gain.total_points || ''));
}
