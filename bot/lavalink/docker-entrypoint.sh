#!/bin/sh
set -e

# Named volumes mount as root; Lavalink runs as user "lavalink" and must write plugins/logs.
mkdir -p /opt/Lavalink/plugins /opt/Lavalink/logs
chown -R lavalink:lavalink /opt/Lavalink/plugins /opt/Lavalink/logs

cd /opt/Lavalink
exec su -s /bin/sh lavalink -c 'exec java -jar Lavalink.jar'
