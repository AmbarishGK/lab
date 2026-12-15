"""Find mimic factors for joints that MuJoCo ties together with equality constraints.

URDF has no closed loops. A gripper linkage or a leg with push rods is written in MJCF as an open
tree plus equality constraints. This script moves one leader joint through its range, and at each
step moves the follower joints until the equality constraints hold again (a Gauss-Newton solve on
MuJoCo's constraint errors and their Jacobian). Then it fits follower = MULT * leader + OFFSET by
least squares.
It prints the fit and its worst error, so you can see whether a straight line is close enough,
and the --mimic options for mjcf_to_urdf.py.

  python3 fit_mimic.py MODEL.xml --leader L --followers F1 F2 ... [--hold J ...] [--set J=VALUE ...]

The solve starts from the model's own pose (each joint at its `ref`) and walks the leader out to
both ends of its range. Other joints stay where they are. --hold J keeps J at 0 (a spring, for
example), --set J=VALUE keeps J at VALUE, and --guess FOLLOWER=VALUE starts a follower there, to
pick the right branch of a linkage. Check that the fitted values stay inside each joint's range.
Needs only `pip install mujoco numpy`.
"""
import argparse
import mujoco
import numpy as np


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('model')
    ap.add_argument('--leader', required=True)
    ap.add_argument('--followers', nargs='+', required=True)
    ap.add_argument('--hold', nargs='*', default=[])
    ap.add_argument('--set', nargs='*', default=[])
    ap.add_argument('--guess', nargs='*', default=[], help='FOLLOWER=VALUE first guess, to pick a branch')
    ap.add_argument('--samples', type=int, default=15)
    ap.add_argument('--steps', type=int, default=200)
    a = ap.parse_args()

    m = mujoco.MjModel.from_xml_path(a.model)
    m.opt.disableflags |= int(mujoco.mjtDisableBit.mjDSBL_CONTACT)
    d = mujoco.MjData(m)
    jid = lambda n: mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_JOINT, n)
    L = jid(a.leader)
    F = [jid(n) for n in a.followers]
    assert L >= 0 and min(F) >= 0, 'unknown joint name'
    start = {jid(k): float(v) for k, v in (s.split('=') for s in a.set)}
    start.update({jid(n): 0.0 for n in a.hold})
    # Followers, and any joint that is not a hinge or slide (for example a ball joint on a push rod),
    # are moved by the solver. Every other joint stays where it was put.
    hinge = (int(mujoco.mjtJoint.mjJNT_HINGE), int(mujoco.mjtJoint.mjJNT_SLIDE))
    free = int(mujoco.mjtJoint.mjJNT_FREE)
    movable = [j for j in range(m.njnt) if j in F or int(m.jnt_type[j]) not in hinge + (free,)]
    dofs = [k for j in movable for k in range(m.jnt_dofadr[j], m.jnt_dofadr[j] + (1 if int(m.jnt_type[j]) in hinge else 3))]
    EQ = int(mujoco.mjtConstraint.mjCNSTR_EQUALITY)
    lo, hi = m.jnt_range[L] if m.jnt_limited[L] else (-1.0, 1.0)
    base = m.qpos0.copy()   # the model's own pose, where its equality constraints hold
    for j, v in list(start.items()) + [(jid(k), float(v)) for k, v in (g.split('=') for g in a.guess)]:
        base[m.jnt_qposadr[j]] = v
    x0 = float(np.clip(base[m.jnt_qposadr[L]], lo, hi))
    # Walk out from the start value in small steps, each solve starting from the last answer,
    # so the linkage follows one branch and never jumps to a mirror solution.
    path = list(np.linspace(x0, hi, a.samples)) + [None] + list(np.linspace(x0, lo, a.samples))
    xs, ys = [], []
    q = base.copy()
    for x in path:
        if x is None:
            q = base.copy()
            continue
        d.qpos[:] = q
        d.qpos[m.jnt_qposadr[L]] = x
        for _ in range(a.steps):
            mujoco.mj_forward(m, d)
            rows = [i for i in range(d.nefc) if d.efc_type[i] == EQ]
            r = d.efc_pos[rows]
            if not len(rows) or np.abs(r).max() < 1e-10:
                break
            J = d.efc_J.reshape(d.nefc, m.nv)[rows][:, dofs]
            step = np.zeros(m.nv)
            dq = -np.linalg.lstsq(J, r, rcond=None)[0]
            step[dofs] = dq * min(1.0, 0.2 / (np.abs(dq).max() + 1e-12))   # small steps converge safely
            mujoco.mj_integratePos(m, d.qpos, step, 1.0)
        mujoco.mj_forward(m, d)
        rows = [i for i in range(d.nefc) if d.efc_type[i] == EQ]
        err = float(np.abs(d.efc_pos[rows]).max()) if rows else 0.0
        q = d.qpos.copy()
        xs.append(x)
        ys.append([d.qpos[m.jnt_qposadr[f]] for f in F] + [err])
    xs, ys = np.array(xs), np.array(ys)
    gap = ys[:, -1].max()
    print(f'leader {a.leader}: {lo:.4f} .. {hi:.4f}, worst constraint gap after solving {gap:.2e} m'
          + ('   NOT SOLVED: try --guess, or more --steps' if gap > 1e-3 else ''))
    opts = []
    for k, n in enumerate(a.followers):
        mult, off = np.polyfit(xs, ys[:, k], 1)
        worst = np.abs(mult * xs + off - ys[:, k]).max()
        rng = m.jnt_range[F[k]] if m.jnt_limited[F[k]] else None
        seen = (ys[:, k].min(), ys[:, k].max())
        out = rng is not None and (seen[0] < rng[0] - 1e-3 or seen[1] > rng[1] + 1e-3)
        print(f'  {n}: {mult:+.4f} * leader {off:+.4f}   worst error {worst:.4f} rad (or m)'
              f'   moves {seen[0]:.3f} .. {seen[1]:.3f}' + ('   OUTSIDE ITS RANGE: try --guess' if out else ''))
        opts.append(f'{n}={a.leader}:{mult:.4f}:{off:.4f}')
    print('--mimic ' + ' '.join(opts))


if __name__ == '__main__':
    main()
