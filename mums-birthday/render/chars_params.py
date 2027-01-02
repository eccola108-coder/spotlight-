"""All sizes, proportions and colours of the family in one place.
Face numbers are in head units (1 = chin to crown of the skull, 0 = middle of the head, -y = front).
Body numbers are in metres."""
import copy

# ------------------------------------------------------------------ FACE (the girl is the base)
FACE = dict(
    # head outline: height, half width, front depth, back depth (multipliers of a rounded ball)
    hz=[-0.50, -0.44, -0.36, -0.27, -0.17, -0.05, 0.08, 0.20, 0.33, 0.50],
    hw=[0.170, 0.210, 0.295, 0.368, 0.405, 0.414, 0.414, 0.415, 0.412, 0.400],
    hf=[0.47, 0.455, 0.425, 0.405, 0.398, 0.395, 0.412, 0.430, 0.430, 0.40],
    hb=[0.00, 0.03, 0.12, 0.25, 0.35, 0.41, 0.435, 0.445, 0.44, 0.43],
    hn=2.25, hm=3.1,
    # eyes
    eye_x=0.172, eye_z=-0.055, eye_y=-0.240, eye_r=0.152, eye_yaw=8,
    lid=0.016, ap_a=0.83, ap_u=0.58, ap_l=0.50, ap_pu=2.3, ap_qu=0.62, ap_pl=2.2, ap_ql=0.72, ap_tilt=0.07,
    crease=0.27, crease_d=0.010,
    iris=0.60, pupil=0.27,
    # nose
    nose_z=-0.172, nose_y=-0.430, nose_r=(0.040, 0.040, 0.033), nose_w=0.030, bridge=0.020,
    # mouth
    mouth_z=-0.312, mouth_a=0.080, lip_u=0.0125, lip_l=0.0165,
    cheek=(0.215, -0.265, -0.185, 0.115), chin=(0.0, -0.315, -0.425, 0.070),
    ear_z=-0.085, ear_y=0.045, ear_s=1.0, ear_out=0.392,
    brow_z=0.158, brow_w=0.100, brow_t=0.0145, brow_arch=0.026, brow_x=0.180,
    lash=0.6, freckles=0.0,
)


def mk(base, **kw):
    d = copy.deepcopy(base); d.update(kw); return d


# ------------------------------------------------------------------ BODIES (metres)
GIRL_BODY = dict(
    hips_z=.655, spine_z=.725, chest_z=.800, neck=(0, .020, .925), head=(0, .012, 1.020), neck_r=.036,
    shoulder=(.112, .012, .888), arm_deg=52, upper=.182, fore=.166, hand=.132,
    arm_r=[.036, .032, .027, .0265, .0185],
    hip=(.058, .004, .605), knee=(.062, -.006, .335), ankle=(.062, .016, .070), leg_r=[.066, .053, .040, .041, .0265], foot=.178,
    torso=dict(z=[.54, .60, .66, .72, .78, .84, .88, .915, .94],
               w=[.090, .112, .112, .098, .098, .106, .106, .078, .045],
               f=[.060, .072, .074, .070, .072, .074, .066, .048, .038],
               b=[.070, .088, .082, .068, .070, .076, .074, .060, .048]),
)

TWIN_BODY = dict(
    hips_z=.545, spine_z=.610, chest_z=.675, neck=(0, .018, .775), head=(0, .010, .862), neck_r=.034,
    shoulder=(.103, .011, .742), arm_deg=52, upper=.154, fore=.142, hand=.120,
    arm_r=[.034, .031, .027, .026, .018],
    hip=(.054, .004, .500), knee=(.058, -.005, .285), ankle=(.058, .015, .064), leg_r=[.062, .050, .039, .039, .026], foot=.165,
    torso=dict(z=[.44, .50, .55, .61, .66, .705, .738, .768, .790], w=[.085, .104, .104, .098, .098, .102, .100, .072, .042],
               f=[.058, .072, .078, .078, .076, .074, .064, .046, .036], b=[.066, .084, .078, .068, .068, .074, .070, .056, .046]),
)

GRANDMA_BODY = dict(
    hips_z=.800, spine_z=.900, chest_z=1.000, neck=(0, .022, 1.150), head=(0, .014, 1.250), neck_r=.045, front=.145,
    shoulder=(.146, .012, 1.100), arm_deg=52, upper=.222, fore=.205, hand=.158,
    arm_r=[.050, .046, .039, .036, .0235],
    hip=(.078, .004, .745), knee=(.080, -.008, .420), ankle=(.076, .018, .078), leg_r=[.088, .072, .055, .052, .033], foot=.222,
    torso=dict(z=[.68, .75, .82, .90, .98, 1.05, 1.10, 1.14, 1.17], w=[.130, .162, .165, .152, .150, .154, .138, .096, .056],
               f=[.090, .118, .126, .124, .134, .128, .094, .062, .048], b=[.100, .130, .125, .105, .104, .110, .100, .076, .060]),
)

MUM_BODY = dict(
    hips_z=.905, spine_z=1.010, chest_z=1.110, neck=(0, .020, 1.268), head=(0, .010, 1.358), neck_r=.0355, front=.115,
    shoulder=(.146, .012, 1.220), arm_deg=54, upper=.244, fore=.224, hand=.164,
    arm_r=[.042, .0355, .030, .0295, .0195],
    hip=(.078, .004, .850), knee=(.076, -.010, .470), ankle=(.070, .020, .085), leg_r=[.086, .066, .047, .046, .027], foot=.222,
    torso=dict(z=[.78, .86, .93, 1.01, 1.08, 1.15, 1.21, 1.25, 1.28], w=[.125, .156, .148, .110, .116, .136, .130, .086, .046],
               f=[.085, .096, .088, .074, .090, .106, .076, .052, .040], b=[.100, .120, .106, .076, .078, .084, .080, .062, .048]),
)

TWIN_FACE = mk(FACE,
    hw=[0.175, 0.222, 0.315, 0.388, 0.418, 0.420, 0.416, 0.415, 0.412, 0.400],
    eye_x=0.170, eye_z=-0.060, eye_r=0.150, ap_u=0.60, ap_l=0.50, ap_tilt=0.04, lash=0.12, iris=0.60,
    nose_z=-0.178, nose_y=-0.428, nose_r=(0.041, 0.038, 0.034), nose_w=0.029,
    mouth_z=-0.318, mouth_a=0.082, lip_u=0.0095, lip_l=0.0135, cheek=(0.225, -0.262, -0.205, 0.125),
    ear_out=0.402, ear_s=1.12, ear_z=-0.080, brow_z=0.150, brow_w=0.095, brow_t=0.0185, brow_arch=0.020, brow_x=0.176, freckles=0.75)

GRANDMA_FACE = mk(FACE,
    hw=[0.185, 0.240, 0.325, 0.378, 0.398, 0.404, 0.408, 0.412, 0.410, 0.400],
    eye_x=0.158, eye_z=-0.020, eye_y=-0.262, eye_r=0.128, ap_a=0.84, ap_u=0.50, ap_l=0.46, ap_tilt=-0.03, lid=0.019, crease=0.24, crease_d=0.013, lash=0.35, iris=0.60,
    nose_z=-0.170, nose_y=-0.440, nose_r=(0.049, 0.046, 0.041), nose_w=0.036, bridge=0.022,
    mouth_z=-0.322, mouth_a=0.086, lip_u=0.0090, lip_l=0.0130, cheek=(0.222, -0.258, -0.215, 0.125), chin=(0.0, -0.320, -0.425, 0.078),
    ear_s=1.10, ear_out=0.385, brow_z=0.150, brow_w=0.098, brow_t=0.0125, brow_arch=0.030, brow_x=0.168, age=1.0)

MUM_FACE = mk(FACE,
    hw=[0.160, 0.196, 0.262, 0.326, 0.368, 0.386, 0.392, 0.396, 0.396, 0.390],
    eye_x=0.158, eye_z=-0.022, eye_y=-0.254, eye_r=0.137, ap_a=0.84, ap_u=0.55, ap_l=0.45, ap_tilt=0.10, lash=0.95, iris=0.60, crease_d=0.011,
    nose_z=-0.165, nose_y=-0.438, nose_r=(0.037, 0.040, 0.032), nose_w=0.028, bridge=0.018,
    mouth_z=-0.318, mouth_a=0.086, lip_u=0.0145, lip_l=0.0190, cheek=(0.200, -0.265, -0.170, 0.108), chin=(0.0, -0.325, -0.430, 0.066),
    brow_z=0.152, brow_w=0.100, brow_t=0.0115, brow_arch=0.036, brow_x=0.166, ear_out=0.372)

PEOPLE = {
    'girl': dict(height=1.35, H=.352, head_c=(0, -.012, 1.158), face=mk(FACE), body=GIRL_BODY, eye='brown',
                 skin='#f3c3a2', hair_free=(-.34, -.74), hair=('#321a10', '#68391f', '#a06a3e')),
    'twin_a': dict(height=1.18, H=.336, head_c=(0, -.012, .993), face=TWIN_FACE, body=TWIN_BODY, eye='hazel', extra='twin',
                   skin='#f5c4a1', hair=('#36210f', '#6d4828', '#a37a4c'), brow=('#4a2e18', '#6b4526', '#8f6237'), paint=dict(lip='#d08a78', lipw=.45, blush=.55)),
    'grandma': dict(height=1.55, H=.318, head_c=(0, -.012, 1.372), face=GRANDMA_FACE, body=GRANDMA_BODY, eye='blue', lash='#4a3a38',
                    skin='#f2c6ab', hair=('#7f7c86', '#b9b6bd', '#eeebe8'), brow=('#6f6a72', '#8f8a90', '#b5b0b2'), paint=dict(lip='#c9736b', lipw=.60, blush=.50)),
    'mum': dict(height=1.66, H=.318, head_c=(0, -.014, 1.480), face=MUM_FACE, body=MUM_BODY, eye='hazel', hair_free=(-.46, -.80),
                skin='#f1c2a3', hair=('#24130c', '#512c1b', '#875434'), brow=('#2c180f', '#4a2a1a', '#6c4229'), paint=dict(lip='#b8485a', lipw=.85, blush=.42, lid='#b97a72')),
}
PEOPLE['twin_b'] = copy.deepcopy(PEOPLE['twin_a'])

# ------------------------------------------------------------------ OUTFITS
def _twin_home(col, stripe, trs, shoe, sole='#f4ead9'):
    return dict(
        top=dict(mat='knit', col=col, hem=.528, sleeve=[.045, .043, .042, .041, .040, .029], sleeve_end=.985, rib=.028, fold=.0035,
                 torso=dict(z=[.47, .528, .556, .61, .66, .705, .738, .768, .800, .83], w=[.108, .108, .122, .118, .114, .114, .108, .084, .058, .048],
                            f=[.082, .082, .094, .093, .090, .088, .076, .056, .039, .033], b=[.084, .084, .094, .084, .080, .084, .082, .076, .066, .058]),
                 neck_c=(0, .019, .800), neck_r=(.0425, .0425), neck_tilt=17, collar_h=.011, collar_t=.0062, thick=.007, yoke=.035,
                 stripes=[(.672, .017, stripe), (.632, .0045, stripe)]),
        trousers=dict(mat='woven2', col=trs, top=.60, hem=.052, leg_z=[.03, .052, .12, .285, .42, .50, .56], leg_r=[.045, .046, .047, .051, .062, .070, .074], fold=.0034,
                      torso=dict(z=[.42, .47, .52, .56, .61], w=[.088, .108, .108, .104, .100], f=[.060, .076, .080, .080, .078], b=[.070, .088, .084, .074, .070])),
        shoe=dict(kind='sneaker', col=shoe, sole=sole, mat='canvas', size=1.12),
    )


def _twin_party(vest, tie):
    return dict(
        top=dict(mat='woven', col='#f4ecdf', hem=.578, sleeve=[.044, .042, .040, .038, .037, .026], sleeve_end=.985, rib=.022, fold=.0036, collar_rib=0,
                 torso=dict(z=[.53, .57, .59, .61, .66, .705, .738, .768, .800, .83], w=[.092, .094, .096, .101, .105, .110, .106, .082, .056, .046],
                            f=[.066, .070, .074, .080, .083, .082, .072, .054, .038, .032], b=[.062, .066, .068, .072, .075, .080, .078, .072, .062, .055]),
                 neck_c=(0, .019, .802), neck_r=(.0415, .0415), neck_tilt=15, collar_h=.012, collar_t=.0045, thick=.005, yoke=.034, blouse=0),
        collar=dict(col='#fbf5ea', w=.030, point=.50), waistcoat=dict(mat='woven2', col=vest, hem=.535, v=.655, arm=.056, button='#d9b45f'), bowtie=dict(col=tie, z=.792),
        trousers=dict(mat='woven2', col='#4b4459', top=.60, hem=.050, leg_z=[.03, .052, .12, .285, .42, .50, .56], leg_r=[.041, .042, .044, .048, .060, .068, .073], fold=.0030, cuffline=0,
                      torso=dict(z=[.42, .47, .52, .56, .61], w=[.086, .104, .105, .104, .102], f=[.058, .074, .079, .080, .080], b=[.068, .086, .083, .077, .074])),
        shoe=dict(kind='boot', col='#5b3526', sole='#2e1b16', size=1.10),
    )


OUTFITS = {
    'girl': {
        'home': dict(
            top=dict(mat='knit', col='#b9566a', hem=.655, sleeve=[.047, .044, .043, .042, .041, .030], sleeve_end=.985, rib=.030, fold=.0035,
                     torso=dict(z=[.60, .655, .685, .72, .78, .84, .88, .915, .945, .98], w=[.112, .112, .126, .121, .116, .118, .112, .088, .060, .050],
                                f=[.080, .080, .093, .089, .088, .088, .078, .058, .040, .034], b=[.088, .088, .099, .089, .084, .088, .088, .084, .076, .068]),
                     neck_c=(0, .020, .944), neck_r=(.0455, .0455), neck_tilt=17, collar_h=.011, collar_t=.0065, thick=.007, yoke=.036),
            skirt=dict(mat='cord', col='#4f4468', top=.705, hem=.395, q=[0, .12, .35, .7, 1], w=[.104, .116, .140, .166, .184], f=[.074, .086, .110, .136, .152], b=[.080, .094, .116, .140, .154],
                       pleats=11, amp=.013, legw=.60),
            legs=dict(mat='tights', col='#e9dcc8', top=.56), shoe=dict(kind='maryjane', col='#6b3b32', sole='#3d2420'),
        ),
        'party': dict(
            top=dict(mat='velvet', col='#70568c', hem=.700, sleeve=[.050, .050, .045, .041, .042, .026], sleeve_end=.985, rib=.024, fold=.0032, collar_rib=0, blouse=0, band_col='#f4e6cf',
                     torso=dict(z=[.66, .70, .72, .78, .84, .88, .915, .945, .98], w=[.090, .096, .101, .107, .114, .112, .088, .060, .050],
                                f=[.064, .070, .075, .080, .084, .077, .058, .040, .034], b=[.062, .068, .072, .076, .084, .086, .084, .076, .068]),
                     neck_c=(0, .020, .944), neck_r=(.0455, .0455), neck_tilt=17, collar_h=.005, collar_t=.0045, thick=.006, yoke=.036),
            collar=dict(col='#f7ecd8', w=.043, mat='woven'), sash=dict(z=(.690, .742), col='#d9a24a', bow='back', bow_s=.090, t=.0055),
            buttons=dict(z=[.868, .836, .804], col='#e6b95f', mat='gold', r=.0062),
            skirt=dict(mat='velvet', col='#70568c', top=.712, hem=.385, q=[0, .10, .35, .7, 1], w=[.100, .120, .160, .196, .214], f=[.074, .092, .128, .160, .176], b=[.074, .094, .130, .162, .178],
                       pleats=14, amp=.015, legw=.55, bands=[(.030, .006, '#d9a24a')]),
            legs=dict(mat='tights', col='#f3e9da', top=.56), shoe=dict(kind='maryjane', col='#4a3358', sole='#2c2033'),
        ),
    },
    'twin_a': {'home': _twin_home('#d0913a', '#f3e6cf', '#4b5674', '#3f7f83'), 'party': _twin_party('#3f7378', '#d99a3d')},
    'twin_b': {'home': _twin_home('#3f7f83', '#f0d9a8', '#6d4f3e', '#c8703a'), 'party': _twin_party('#9c5a36', '#3f7f83')},
    'grandma': {
        'home': dict(forearm=True,
            top=dict(mat='print', col='#5b7f86', hem=.870, sleeve=[.064, .060, .057, .055, .050, .050], sleeve_end=.60, rib=.026, fold=.0038, collar_rib=0, blouse=0, thick=.006, vox=.0042,
                     torso=dict(z=[.82, .87, .92, .98, 1.05, 1.10, 1.14, 1.175, 1.21], w=[.135, .149, .158, .162, .168, .152, .114, .078, .064],
                                f=[.106, .119, .130, .142, .140, .106, .072, .052, .044], b=[.090, .101, .108, .110, .118, .114, .102, .088, .078]),
                     neck_c=(0, .022, 1.172), neck_r=(.057, .057), neck_tilt=18, collar_h=.006, collar_t=.005, yoke=.050, melt=.055),
            collar=dict(col='#f6ecd9', w=.046, mat='woven'),
            skirt=dict(mat='print', col='#5b7f86', top=.910, hem=.400, q=[0, .10, .35, .7, 1], w=[.155, .172, .202, .222, .232], f=[.124, .140, .166, .182, .190], b=[.106, .132, .168, .186, .194], pleats=12, amp=.013, legw=.45),
            apron=dict(col='#f1e3c9', trim='#b9566a', z=.915, bib=1.085, hem=.480), 
            legs=dict(mat='tights', col='#d9ab8c', top=.60), shoe=dict(kind='slipper', col='#9c4a5c', sole='#e6d6bd', mat='velvet', w=1.05),
        ),
        'party': dict(
            top=dict(mat='velvet', col='#5b4470', hem=.870, sleeve=[.062, .057, .053, .050, .048, .034], sleeve_end=.985, rib=.022, fold=.0036, collar_rib=0, blouse=0, thick=.006, vox=.0042,
                     torso=dict(z=[.82, .87, .92, .98, 1.05, 1.10, 1.14, 1.175, 1.21], w=[.135, .148, .156, .160, .166, .150, .112, .077, .063],
                                f=[.106, .118, .128, .140, .138, .104, .071, .051, .043], b=[.090, .100, .106, .108, .116, .113, .101, .087, .077]),
                     neck_c=(0, .022, 1.172), neck_r=(.056, .056), neck_tilt=18, collar_h=.011, collar_t=.0052, yoke=.049, melt=.055),
            sash=dict(z=(.880, .915), col='#4a3660', t=.004, mat='satin'),
            skirt=dict(mat='velvet', col='#5b4470', top=.905, hem=.330, q=[0, .10, .35, .7, 1], w=[.154, .170, .198, .218, .236], f=[.123, .138, .160, .176, .190], b=[.105, .130, .164, .182, .196], pleats=11, amp=.014, legw=.45),
            shawl=dict(col='#e6cfa0', mat='lace'), legs=dict(mat='tights', col='#c9a08c', top=.55), shoe=dict(kind='pump', col='#4a3348', w=1.06),
        ),
    },
    'mum': {
        'party': dict(forearm=True, bare=.075,
            top=dict(mat='crepe', col='#a8405c', hem=.985, sleeve=[.054, .049, .046, .043, .040, .040], sleeve_end=.64, rib=.0, fold=.0030, collar_rib=0, blouse=0, thick=.0055, vox=.0040,
                     torso=dict(z=[.95, .985, 1.03, 1.08, 1.15, 1.21, 1.25, 1.285, 1.31], w=[.100, .108, .117, .125, .146, .140, .104, .080, .070],
                                f=[.066, .073, .084, .099, .115, .086, .062, .050, .044], b=[.066, .074, .079, .084, .092, .090, .080, .070, .062]),
                     neck_c=(0, .006, 1.262), neck_r=(.088, .078), neck_tilt=24, collar_h=.0, yoke=.042, melt=.045),
            sash=dict(z=(.985, 1.040), col='#7d2f49', bow='front', bow_x=.060, bow_s=.058, t=.005),
            skirt=dict(mat='crepe', col='#a8405c', top=1.000, hem=.505, q=[0, .08, .30, .65, 1], w=[.113, .136, .200, .258, .292], f=[.078, .100, .158, .210, .240], b=[.080, .108, .168, .218, .246], pleats=13, amp=.021, legw=.40, wave=.008),
            legs=dict(mat='tights', col='#e3b291', top=.72), shoe=dict(kind='pump', col='#8a3a55'),
        ),
    },
}
