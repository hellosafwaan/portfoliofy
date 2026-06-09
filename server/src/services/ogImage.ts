import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'fs';
import { join } from 'path';

const graphikMedium = readFileSync(join(__dirname, '../../assets/Graphik-Medium.woff'));
const graphikRegular = readFileSync(join(__dirname, '../../assets/Graphik-Regular.woff'));

const gridSvg =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTQwIDBIMHY0MGg0MFYweiIgZmlsbD0ibm9uZSIvPjxwYXRoIGQ9Ik0zOS41IDB2NDBNMCAzOS41aDQwIiBzdHJva2U9IiNlNWU1ZTUiIHN0cm9rZS13aWR0aD0iMSIvPjwvc3ZnPg==';

export interface OgImageData {
  name: string;
  role: string;
  location: string;
  profileImageUrl: string;
}

export async function generateOgImage(data: OgImageData): Promise<Buffer> {
  const { name, role, location, profileImageUrl } = data;

  let subtitle = role;
  if (role && location) {
    subtitle = `${role} in ${location}`;
  } else if (!role && location) {
    subtitle = `Based in ${location}`;
  }

  const subtitleNode = subtitle
    ? {
        type: 'div',
        props: {
          style: {
            fontFamily: 'Graphik-Regular',
            fontSize: 36,
            color: '#4a4a4a',
            textAlign: 'center',
            letterSpacing: '-0.01em',
          },
          children: subtitle,
        },
      }
    : null;

  const element = {
    type: 'div',
    props: {
      style: {
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fafafa',
        position: 'relative',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundImage: `url(${gridSvg})`,
              backgroundSize: '40px 40px',
            },
          },
        },
        {
          type: 'div',
          props: {
            style: {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundImage:
                'radial-gradient(circle at 50% 50%, rgba(250,250,250,1) 0%, rgba(250,250,250,0) 70%)',
            },
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
              padding: '0 40px',
            },
            children: [
              {
                type: 'img',
                props: {
                  src: profileImageUrl,
                  style: {
                    width: '180px',
                    height: '180px',
                    borderRadius: '90px',
                    objectFit: 'cover',
                    marginBottom: '40px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                    border: '4px solid white',
                  },
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontFamily: 'Graphik-Medium',
                    fontSize: 68,
                    fontWeight: 500,
                    color: '#111111',
                    marginBottom: '16px',
                    textAlign: 'center',
                    letterSpacing: '-0.02em',
                  },
                  children: name,
                },
              },
              subtitleNode,
            ].filter(Boolean),
          },
        },
      ],
    },
  };

  // satori accepts plain React-element-shaped objects at runtime
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svg = await satori(element as any, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Graphik-Medium', data: graphikMedium, weight: 500, style: 'normal' },
      { name: 'Graphik-Regular', data: graphikRegular, weight: 400, style: 'normal' },
    ],
  });

  const resvg = new Resvg(svg);
  return Buffer.from(resvg.render().asPng());
}
