const os = require('os');

const interfaces = os.networkInterfaces();
console.log("--- NETWORK INTERFACES ---");
for (const name of Object.keys(interfaces)) {
    console.log(`Interface: ${name}`);
    for (const iface of interfaces[name]) {
        console.log(`  Family: ${iface.family}`);
        console.log(`  Internal: ${iface.internal}`);
        console.log(`  Address: ${iface.address}`);
        console.log(`  -------------------`);
    }
}
