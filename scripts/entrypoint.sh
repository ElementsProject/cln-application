#!/bin/sh
EXISTING_PUBKEY=""
GETINFO_RESPONSE=""
LIGHTNING_RPC=$LIGHTNING_DATA_DIR"/$BITCOIN_NETWORK""/lightning-rpc"

getinfo_request() {
  cat <<EOF
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "getinfo",
  "params": []
}
EOF
}

createrune_request() {
  cat <<EOF
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "createrune",
  "params": [null, [["For Application#"]]]
}
EOF
}

commando_datastore_request() {
  cat <<EOF
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "datastore",
  "params": [["commando", "runes", "$UNIQUE_ID"], "$RUNE"]
}
EOF
}

generate_new_rune() {
  COUNTER=0
  RUNE=""
  while { [ "$RUNE" = "" ] || [ "$RUNE" = "null" ]; } && [ $COUNTER -lt 10 ]; do
    # Send 'createrune' request
    echo "Generating rune attempt: $COUNTER"
    COUNTER=$((COUNTER+1))

    RUNE_RESPONSE=$( (echo "$(createrune_request)"; sleep 2) | socat - UNIX-CONNECT:"$LIGHTNING_RPC")

    RUNE=$(echo "$RUNE_RESPONSE" | jq -r '.result.rune')
    UNIQUE_ID=$(echo "$RUNE_RESPONSE" | jq -r '.result.unique_id')

    if [ "$RUNE" != "" ] && [ "$RUNE" != "null" ]; then
      # Save rune in env file; the value itself is never printed
      echo "LIGHTNING_RUNE=\"$RUNE\"" >> "$LIGHTNING_VARS_FILE"
      echo "New rune saved to $LIGHTNING_VARS_FILE"
    else
      echo "createrune returned no rune: $(echo "$RUNE_RESPONSE" | jq -r '.error.message // "empty response"')"
    fi

    if [ "$UNIQUE_ID" != "" ] &&  [ "$UNIQUE_ID" != "null" ]; then
      # This will fail for v>23.05
      DATASTORE_RESPONSE=$( (echo "$(commando_datastore_request)"; sleep 1) | socat - UNIX-CONNECT:"$LIGHTNING_RPC") > /dev/null
    fi
  done
  if [ $COUNTER -eq 10 ] && [ "$RUNE" = "" ]; then
    echo "Error: Unable to generate rune for application authentication!"
  fi
}

# Read existing pubkey and rune by key, the same way the backend reads this file:
# any line order, optional quotes, surrounding whitespace and CR ignored
if [ -f "$LIGHTNING_VARS_FILE" ]; then
  EXISTING_PUBKEY=$(sed -n 's/^[[:space:]]*LIGHTNING_PUBKEY=//p' "$LIGHTNING_VARS_FILE" | tail -n1 | sed 's/[[:space:]]*$//; s/^"//; s/"$//')
  EXISTING_RUNE=$(sed -n 's/^[[:space:]]*LIGHTNING_RUNE=//p' "$LIGHTNING_VARS_FILE" | tail -n1 | sed 's/[[:space:]]*$//; s/^"//; s/"$//')
  echo "Found existing commando config at $LIGHTNING_VARS_FILE"
fi

# Getinfo from CLN; give up after roughly 30 minutes so a wrong socket path
# surfaces as a failed start instead of a container that hangs forever
WAIT_ATTEMPTS=0
MAX_WAIT_ATTEMPTS=1800
until [ "$GETINFO_RESPONSE" != "" ]
do
  if [ $WAIT_ATTEMPTS -ge $MAX_WAIT_ATTEMPTS ]; then
    echo "Error: lightningd did not answer on $LIGHTNING_RPC after $WAIT_ATTEMPTS attempts"
    exit 1
  fi
  WAIT_ATTEMPTS=$((WAIT_ATTEMPTS+1))
  echo "Waiting for lightningd at $LIGHTNING_RPC (attempt $WAIT_ATTEMPTS of $MAX_WAIT_ATTEMPTS)"
  # Send 'getinfo' request
  GETINFO_RESPONSE=$( (echo "$(getinfo_request)"; sleep 1) | socat - UNIX-CONNECT:"$LIGHTNING_RPC")
done
# Write 'id' from the response as pubkey
LIGHTNING_PUBKEY="$(jq -n "$GETINFO_RESPONSE" | jq -r '.result.id')"
echo "Node pubkey: $LIGHTNING_PUBKEY"

# Compare existing pubkey with current
if [ "$EXISTING_PUBKEY" != "$LIGHTNING_PUBKEY" ] ||
  [ "$EXISTING_RUNE" = "" ] ||
  [ "$EXISTING_RUNE" = "null" ]; then
  # Pubkey changed or missing rune; rewrite new data on the file.
  echo "Pubkey mismatched or missing rune; generating a new rune."
  cat /dev/null > "$LIGHTNING_VARS_FILE"
  chmod 600 "$LIGHTNING_VARS_FILE"
  echo "LIGHTNING_PUBKEY=\"$LIGHTNING_PUBKEY\"" >> "$LIGHTNING_VARS_FILE"
  generate_new_rune
else
  echo "Pubkey matches with existing pubkey."
  chmod 600 "$LIGHTNING_VARS_FILE"
fi

exec "$@"
