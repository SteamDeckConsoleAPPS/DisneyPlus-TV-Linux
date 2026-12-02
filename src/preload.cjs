'use strict';
const { contextBridge } = require('electron');
const platform = /*__PLATFORM__*/null;
const gamepad = /*__GAMEPAD__*/null;
const metadata = /*__METADATA__*/null;
contextBridge.executeInMainWorld({ func: platform, args: [metadata] });
contextBridge.executeInMainWorld({ func: gamepad });
