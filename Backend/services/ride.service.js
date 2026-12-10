const rideModel = require('../models/ride.model');
const mapService = require('./maps.service');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

async function getFare(pickup, destination) {

    if (!pickup || !destination) {
        throw new Error('Pickup and destination are required');
    }

    const distanceTime = await mapService.getDistanceTime(pickup, destination);

    const baseFare = {
        auto: 30,
        car: 50,
        moto: 20
    };

    const perKmRate = {
        auto: 10,
        car: 15,
        moto: 8
    };

    const perMinuteRate = {
        auto: 2,
        car: 3,
        moto: 1.5
    };



    const fare = {
        auto: Math.round(baseFare.auto + ((distanceTime.distance.value / 1000) * perKmRate.auto) + ((distanceTime.duration.value / 60) * perMinuteRate.auto)),
        car: Math.round(baseFare.car + ((distanceTime.distance.value / 1000) * perKmRate.car) + ((distanceTime.duration.value / 60) * perMinuteRate.car)),
        moto: Math.round(baseFare.moto + ((distanceTime.distance.value / 1000) * perKmRate.moto) + ((distanceTime.duration.value / 60) * perMinuteRate.moto))
    };

    return fare;


}

module.exports.getFare = getFare;


function getOtp(num) {
    function generateOtp(num) {
        const otp = crypto.randomInt(Math.pow(10, num - 1), Math.pow(10, num)).toString();
        return otp;
    }
    return generateOtp(num);
}


module.exports.createRide = async ({
    user, pickup, destination, vehicleType
}) => {
    if (!user || !pickup || !destination || !vehicleType) {
        throw new Error('All fields are required');
    }

    const fare = await getFare(pickup, destination);



    const ride = rideModel.create({
        user,
        pickup,
        destination,
        otp: getOtp(6),
        fare: fare[ vehicleType ]
    })

    return ride;
}

// A conditional update keeps a second driver from accepting the same ride.
function transition(filter, status, extra = {}) {
    return rideModel.findOneAndUpdate(filter, { $set: { status, ...extra } }, { new: true })
        .populate('user', 'fullname socketId').populate('captain', 'fullname vehicle socketId');
}

module.exports.confirmRide = async ({ rideId, captain }) => {
    const ride = await transition({ _id: rideId, status: 'pending' }, 'accepted', { captain: captain._id }).select('+otp');
    if (!ride) throw new Error('Ride is no longer available');
    return ride;
};
module.exports.startRide = async ({ rideId, otp, captain }) => {
    const ride = await transition({ _id: rideId, captain: captain._id, status: 'accepted', otp }, 'ongoing');
    if (!ride) throw new Error('Ride unavailable or invalid OTP');
    return ride;
};
module.exports.endRide = async ({ rideId, captain }) => {
    const ride = await transition({ _id: rideId, captain: captain._id, status: 'ongoing' }, 'completed');
    if (!ride) throw new Error('Ride is not ongoing');
    return ride;
};
