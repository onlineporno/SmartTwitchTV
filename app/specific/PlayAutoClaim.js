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
//Claims the channel bonus chest and finished drops while a live stream plays, driven by the PlayChannelPoints
//minute tick, both are off by default. Ported from SmarterPurpleTV PlayAutoClaim.js
//<https://github.com/YofarDev/SmarterPurpleTV>, which adapted the drops query, claim mutation and eligibility rules
//from BetterTTV src/modules/auto_claim <https://github.com/night/betterttv>, Copyright (c) 2023 NightDev, LLC, MIT License.
//Uses Twitch's undocumented GraphQL API, any failure here is silent and only skips a claim.
var PlayAutoClaim_Ticks = 0;
//Drops take minutes to hours, check them less often than the channel bonus
var PlayAutoClaim_DropsEvery = 5;

//Called once per minute of live playback, paused and background minutes are skipped
function PlayAutoClaim_Tick(channelId) {
    if (Settings_Obj_default('auto_claim_bonus')) PlayAutoClaim_BonusCheck(channelId);
    if (Settings_Obj_default('auto_claim_drops') && PlayAutoClaim_Ticks % PlayAutoClaim_DropsEvery === 0) PlayAutoClaim_DropsCheck();

    PlayAutoClaim_Ticks++;
}

function PlayAutoClaim_Notify(text) {
    if (Settings_Obj_default('auto_claim_notify')) OSInterface_showToast(text);
}

function PlayAutoClaim_Gql(body, callback) {
    FullxmlHttpGet(PlayClip_BaseUrl, Main_OAuth_User_Headers, callback, noop_fun, 0, 0, 'POST', JSON.stringify(body));
}

function PlayAutoClaim_Data(obj) {
    if (obj.status !== 200) return null;

    try {
        return JSON.parse(obj.responseText).data;
    } catch (e) {
        return null;
    }
}

function PlayAutoClaim_BonusCheck(channelId) {
    PlayAutoClaim_Gql(
        {query: 'query { user(id: "' + parseInt(channelId, 10) + '") { id channel { self { communityPoints { availableClaim { id } } } } } }'},
        PlayAutoClaim_BonusCheckSuccess
    );
}

function PlayAutoClaim_BonusCheckSuccess(obj) {
    var data = PlayAutoClaim_Data(obj),
        user = data && data.user,
        points = user && user.channel && user.channel.self && user.channel.self.communityPoints,
        stream = PlayChannelPoints_GetStream();

    //Only claim on the channel still being watched
    if (!points || !points.availableClaim || !stream || !Main_A_equals_B(user.id, stream.channel_id)) return;

    PlayAutoClaim_Gql(
        {
            query:
                'mutation { claimCommunityPoints(input: {channelID: "' +
                user.id +
                '", claimID: "' +
                points.availableClaim.id +
                '"}) { error { code } } }'
        },
        PlayAutoClaim_BonusClaimSuccess
    );
}

function PlayAutoClaim_BonusClaimSuccess(obj) {
    var data = PlayAutoClaim_Data(obj),
        result = data && data.claimCommunityPoints;

    if (result && !result.error) PlayAutoClaim_Notify(STR_POINTS_BONUS_CLAIMED);
}

function PlayAutoClaim_DropsCheck() {
    PlayAutoClaim_Gql(
        {
            query:
                'query Inventory { currentUser { id inventory { dropCampaignsInProgress { id self { isAccountConnected } ' +
                'timeBasedDrops { id requiredMinutesWatched self { isClaimed currentMinutesWatched dropInstanceID hasPreconditionsMet } } } } } }'
        },
        PlayAutoClaim_DropsCheckSuccess
    );
}

function PlayAutoClaim_DropsCheckSuccess(obj) {
    var data = PlayAutoClaim_Data(obj),
        user = data && data.currentUser,
        campaigns = user && user.inventory && user.inventory.dropCampaignsInProgress;

    if (!campaigns) return;

    var i = 0,
        j,
        len = campaigns.length,
        drops,
        drop;

    for (i; i < len; i++) {
        //Game account not linked: Twitch accepts the claim but the drop stays unclaimed, it would be claimed again on every check
        if (campaigns[i].self && campaigns[i].self.isAccountConnected === false) continue;

        drops = campaigns[i].timeBasedDrops || [];

        for (j = 0; j < drops.length; j++) {
            drop = drops[j];

            if (
                !drop.self ||
                drop.self.isClaimed ||
                drop.self.currentMinutesWatched < drop.requiredMinutesWatched ||
                !drop.self.hasPreconditionsMet
            ) {
                continue;
            }

            PlayAutoClaim_Gql(
                {
                    query: 'mutation ClaimDrop($input: ClaimDropRewardsInput!) { claimDropRewards(input: $input) { status } }',
                    variables: {input: {dropInstanceID: drop.self.dropInstanceID || user.id + '#' + campaigns[i].id + '#' + drop.id}}
                },
                PlayAutoClaim_DropClaimSuccess
            );
        }
    }
}

function PlayAutoClaim_DropClaimSuccess(obj) {
    var data = PlayAutoClaim_Data(obj);

    if (data && data.claimDropRewards && (data.claimDropRewards.status + '').indexOf('ELIGIBLE_FOR_') === 0) {
        PlayAutoClaim_Notify(STR_POINTS_DROP_CLAIMED);
    }
}
