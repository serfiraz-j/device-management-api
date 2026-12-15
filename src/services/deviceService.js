const deviceRepository = require('../repositories/deviceRepository');

function toDeviceDTO(device) {
  return {
    id: device.id,
    name: device.name,
    serialNumber: device.serial_number,
    status: device.status,
    family: device.family,
    battery: device.battery,
    lastSeen: device.last_seen,
    createdAt: device.created_at,
    updatedAt: device.updated_at,
  };
}

async function listDevices(serialNumber) {
  const devices =
    serialNumber === undefined
      ? await deviceRepository.findAll()
      : await deviceRepository.findBySerialNumber(serialNumber);

  return devices.map(toDeviceDTO);
}

async function getDeviceById(id) {
  const device = await deviceRepository.findById(id);

  if (!device) {
    return null;
  }

  return toDeviceDTO(device);
}

async function createDevice(data) {
  const createdDevice = await deviceRepository.create(data);

  return toDeviceDTO(createdDevice);
}

async function updateDevice(id, data) {
  const updatedDevice = await deviceRepository.update(id, data);

  if (updatedDevice === null) {
    return null;
  }

  return toDeviceDTO(updatedDevice);
}

async function patchDevice(id, data) {
  const device = await deviceRepository.patch(id, data);
  return device === null ? null : toDeviceDTO(device);
}

async function deleteDevice(id) {
  return deviceRepository.remove(id);
}

module.exports = {
  listDevices,
  getDeviceById,
  createDevice,
  updateDevice,
  patchDevice,
  deleteDevice,
};
