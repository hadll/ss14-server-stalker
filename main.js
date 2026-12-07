
const mainTable = "mainTable"
const favTable = "favTable"

const alertErrorType = {
    "icon": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" data-attribution="cc0-icons" viewBox="0 0 24 24"><path d="M18.364 5.636 5.636 18.364m0-12.728 12.728 12.728"/></svg>'
}
const alertWarningType = {
}
const alertNoticeType = {
    "icon": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" data-attribution="cc0-icons" viewBox="0 0 24 24"><path d="M2 22.003h.256c2.63 0 5.157-1.013 7.059-2.822.854.208 1.755.319 2.685.319 5.523 0 10-3.918 10-8.75S17.523 2 12 2 2 5.918 2 10.75c0 2.44 1.142 4.648 2.984 6.235.01.009.013.023.008.035a18.2 18.2 0 0 1-2.673 4.583l-.319.4ZM12 15.5V9m0-3.5h.01"/></svg>'
}
const alertNotificationsType = {
    "icon":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" data-attribution="cc0-icons" viewBox="0 0 24 24"> <path fill="#000" d="M12 3a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1Z"/><path d="M12 3a6 6 0 0 0-6 6c0 7-2 10-2 10h16s-2-3-2-10a6 6 0 0 0-6-6Zm0 0a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1Zm2.5 16.5a2.5 2.5 0 0 1-5 0"/></svg>'
}

var currentAlerts = {

}

var favouriteServers = {

}

const hub_url = 'https://hub.spacestation14.com/api/servers';
var hub_servers = []

// SOURCE: mozilla web docs (https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API)
function askNotificationPermission() {
  // Check if the browser supports notifications
  if (!("Notification" in window)) {
    console.log("This browser does not support notifications.");
    return;
  }
  Notification.requestPermission().then((permission) => {
    // set the button to shown or hidden, depending on what the user answers
    notificationBtn.style.display = permission === "granted" ? "none" : "block";
  });
}

function show_alert(type, title, description){
    
}

function create_server_listing(server_json){
    if (server_json.statusData.name == null) {
        return // not even gonna try if it has no name...
    }

    var row = document.createElement("tr")
    row.id = server_json.address

    var name = document.createElement("td")
    name.textContent = server_json.statusData.name

    var players = document.createElement("td")
    var curPlayers = server_json.statusData.players
    var maxPlayers = server_json.statusData.soft_max_players
    if (curPlayers == null) {
        curPlayers = "???"
    }
    if (maxPlayers == null) {
        maxPlayers = "???"
    }
    players.textContent = curPlayers + "/" + maxPlayers

    var time = document.createElement("td")
    var curTime = server_json.statusData.round_start_time
    if (curTime == null){
        curTime = "Lobby"
    }else{
        var timeDate = new Date(curTime)
        var minutes = Math.floor((Date.now() - timeDate.getTime()) / 60000)
        var hours = Math.floor(minutes / 60)
        if (hours >= 1) {
            curTime = hours + "H "+minutes%60+"M"
        }else{
            curTime = minutes+"M"
        }
        
    }
    time.textContent = curTime

    var favData = document.createElement("td")
    var favourite = document.createElement("button")
    favourite.textContent = "Favourite"
    favourite.onclick = function(){
        toggle_favourite(server_json.address)
    }
    favData.appendChild(favourite)

    row.appendChild(name)
    row.appendChild(time)
    row.appendChild(players)
    row.appendChild(favData)

    if (is_favourite(server_json.address)){
        document.getElementById(favTable).appendChild(row)
    }else{
        document.getElementById(mainTable).appendChild(row)
    }
}

function set_cookie(key, value){
    var sets = document.cookie.split("; ")
    if (document.cookie == ""){
        sets = []
    }
    var found_cookie = false
    for (var i = 0; i<sets.length; i++){
        if (sets[i].startsWith(key)) {// a little naive but it wont be an issue for this project
            sets[i] = key+"="+JSON.stringify(value)
            found_cookie = true
            break
        }
    }
    if (!found_cookie){
        sets.push(key+"="+JSON.stringify(value))
    }
    console.log(sets)
    document.cookie = sets.join("; ")
    console.log(document.cookie)
}
function get_cookie(key){
    var sets = document.cookie.split("; ")
    if (document.cookie == ""){
        return null
    }
    for (var i = 0; i<sets.length; i++){
        if (sets[i].startsWith(key)) {// a little naive but it wont be an issue for this project
            return JSON.parse(sets[i].split("=")[1])
        }
    }
    return null
}

function load_cookies(){
    favouriteServers = get_cookie("favourites")
    if (favouriteServers == null) {
        favouriteServers = {}
    }
}

function toggle_favourite(server){
    var table_to_move_to
    if (is_favourite(server)){
        favouriteServers[server] = null
        table_to_move_to = document.getElementById(mainTable)
    }else{
        favouriteServers[server] = true
        table_to_move_to = document.getElementById(favTable)
    }
    var server_after = find_server_after(server, table_to_move_to)
    if (server_after == null){
        table_to_move_to.appendChild(document.getElementById(server))
    }else{
        table_to_move_to.insertBefore(document.getElementById(server), server_after)
    }
    set_cookie("favourites", favouriteServers)
}

function is_favourite(server_ip){
    return (favouriteServers[server_ip])
}

function hub_response(response){
    if (response.status != 200){
        show_alert(alertErrorType, "Failed to reach hub", "Server returned an error: "+toString(response.status))
        return
    }

    response.json().then((json) => {
        hub_servers = json.sort((a,b) => {return b.statusData.players - a.statusData.players})
        for(let i = 0; i < hub_servers.length; i++){
            create_server_listing(hub_servers[i])
        }
    })    
    
}

function find_server_after(server, table){
    var found_server = false
    for (var i=0; i<hub_servers.length; i++){
        if (found_server) {
            var server_listing = document.getElementById(hub_servers[i].address)
            if (server_listing != null && server_listing.parentElement == table){
                return server_listing
            }
        }
        if (hub_servers[i].address == server) {
            found_server = true
        }
    }   
    return null
}

load_cookies()

fetch(hub_url, {method: "GET"}).then(hub_response)

Notification.requestPermission((result) => {
  console.log(result);
});
