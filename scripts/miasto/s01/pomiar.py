import sys; sys.path.insert(0,'/private/tmp/claude-501/s/308155593953/scratchpad/spoty'); from wspolne import *
import numpy as np
for k,n in dict(cialo='freerealistic_male_character_model',wlosy='curly_hair_2_angel_-_character_hair_free',buty='skate_shoes',jeansy='jnco_twin_cannon_baggy_jeans',kurtka='modern_denim_jacket').items():
    czysto(); F[k]=n; O=wczytaj(k); d={}
    for i,o in enumerate(O):
        # osie gry: x przód (−y Blendera), y góra (z), z bok (−x)
        m=o.data; m.calc_loop_triangles(); V=np.array([v.co for v in m.vertices]); P=np.c_[-V[:,1],V[:,2],-V[:,0]]; T=np.array([t.loops for t in m.loop_triangles]); L=np.array([l.vertex_index for l in m.loops]); U=np.array([u.uv for u in m.uv_layers[0].data]); N=np.array([c.vector for c in m.corner_normals]); N=np.c_[-N[:,1],N[:,2],-N[:,0]]
        W=np.c_[L,np.round(U*8192),np.round(N*50)]; _,a,b=np.unique(W,axis=0,return_index=True,return_inverse=True); b=b.ravel(); d[f'{i}_nazwa']=o.data.materials[0].name; d[f'{i}_P']=P[L[a]]; d[f'{i}_U']=U[a]; d[f'{i}_N']=N[a]; d[f'{i}_T']=b[T]; d[f'{i}_W']=L[a]
        print('##',k,i,o.name,len(a),len(T),P.min(0).round(3),P.max(0).round(3))
        for t in o.data.materials[0].node_tree.nodes:
            if t.type=='TEX_IMAGE': j=t.image; q=j.name; j.filepath_raw=f'{sys.path[0] and "/private/tmp/claude-501/s/308155593953/scratchpad/s01"}/obr-{k}-{i}-{q}.png'; j.file_format='PNG'; j.save(); print('   ',q,[l.to_socket.name+'/'+l.to_node.type for l in t.outputs[0].links],[l.to_socket.name for l in t.outputs[1].links])
    np.savez(f'/private/tmp/claude-501/s/308155593953/scratchpad/s01/{k}.npz',**d)
