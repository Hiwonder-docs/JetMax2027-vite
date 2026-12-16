// Available tutorials, shared by the homepage dialog and navigation menu.
export const kitVersions = [
  {
    id: 'orin-nano',
    name: 'Jetson Orin Nano',
    description: 'JetMax user manual, robotic arm control, AI vision, and application courses',
    entry: 'docs/1.%20JetMax%20User%20Manual.html'
  },
  {
    id: 'raspberrypi',
    name: 'Raspberry Pi 5',
    description: 'JetMax user manual, robotic arm control, AI vision, and application courses for Raspberry Pi 5',
    entry: 'docs/1.%20JetMax%20User%20Manual.html'
  }
]

export const documentationVersions = [
  { id: 'latest', name: 'Latest', entry: '' },
  ...kitVersions
]
